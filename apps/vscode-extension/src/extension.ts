import path from "node:path";
import * as vscode from "vscode";
import { normalizeWithPricing, redactEvent, summarizeUsage, type ProviderAdapter, type UsageSummary } from "@ai-usage-bubble/core";
import { UsageStore } from "@ai-usage-bubble/db";
import { ClaudeProvider, CodexProvider, CopilotProvider } from "@ai-usage-bubble/providers";
import { defaultPricing } from "./pricing.js";

let controller: UsageController | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  controller = new UsageController(context);
  context.subscriptions.push(controller);
  await controller.start();
}

export function deactivate(): void {
  controller?.dispose();
}

class UsageController implements vscode.Disposable {
  private readonly statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
  private readonly store: UsageStore;
  private readonly dashboardProvider: DashboardProvider;
  private timer: NodeJS.Timeout | undefined;
  private privacyMode = true;

  constructor(private readonly context: vscode.ExtensionContext) {
    const dbPath = path.join(context.globalStorageUri.fsPath, "ai-usage-analytics.sqlite");
    this.store = new UsageStore(dbPath);
    this.dashboardProvider = new DashboardProvider(() => this.summary(), () => this.privacyMode);

    context.subscriptions.push(
      this.statusBar,
      vscode.window.registerWebviewViewProvider("aiUsage.dashboard", this.dashboardProvider),
      vscode.commands.registerCommand("aiUsage.openDashboard", () => this.dashboardProvider.revealDashboard()),
      vscode.commands.registerCommand("aiUsage.resetCache", () => this.resetCache()),
      vscode.commands.registerCommand("aiUsage.exportCsv", () => this.exportCsv()),
      vscode.commands.registerCommand("aiUsage.privacyMode", () => this.togglePrivacyMode())
    );
  }

  async start(): Promise<void> {
    this.statusBar.command = "aiUsage.openDashboard";
    this.statusBar.tooltip = "AI Usage Analytics estimates from local logs";
    this.statusBar.show();

    const config = vscode.workspace.getConfiguration("aiUsageBubble");
    this.privacyMode = config.get<boolean>("privacyMode", true);

    await this.scan();
    const interval = config.get<number>("scanIntervalMs", 10000);
    this.timer = setInterval(() => void this.scan(), interval);
  }

  dispose(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
    this.store.close();
  }

  private async scan(): Promise<void> {
    const adapters = this.adapters();
    const events = [];

    for (const adapter of adapters) {
      try {
        const files = await adapter.discoverLogPaths();
        for (const file of files) {
          const parsed = await adapter.parseFile(file);
          events.push(...parsed.map((event) => normalizeWithPricing(event, defaultPricing)));
        }
      } catch (error) {
        console.error(`AI Usage Analytics failed scanning ${adapter.displayName}`, error);
      }
    }

    this.store.insertEvents(events);
    this.refresh();
  }

  private adapters(): ProviderAdapter[] {
    const config = vscode.workspace.getConfiguration("aiUsageBubble");
    return [
      new ClaudeProvider(),
      new CopilotProvider(),
      new CodexProvider({ logRoots: config.get<string[]>("codexLogRoots", []) })
    ];
  }

  private summary(): UsageSummary {
    const events = this.store.allEvents().map((event) =>
      this.privacyMode
        ? redactEvent(event, { privacyMode: true, redactPaths: true, includePromptPreview: false })
        : event
    );
    return summarizeUsage(events, defaultPricing);
  }

  private refresh(): void {
    const summary = this.summary();
    const quota = statusQuotaText(summary);
    this.statusBar.text = `AI: ${formatTokens(summary.tokensToday)} tok · $${summary.costToday.toFixed(2)} · ${quota}`;
    this.dashboardProvider.refresh();
  }

  private async resetCache(): Promise<void> {
    this.store.reset();
    this.refresh();
    await vscode.window.showInformationMessage("AI Usage Analytics local cache reset.");
  }

  private async exportCsv(): Promise<void> {
    const uri = await vscode.window.showSaveDialog({
      defaultUri: vscode.Uri.file(path.join(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? this.context.globalStorageUri.fsPath, "ai-usage-export.csv")),
      filters: { CSV: ["csv"] },
      saveLabel: "Export CSV"
    });

    if (!uri) {
      return;
    }

    await vscode.workspace.fs.writeFile(uri, Buffer.from(this.store.exportCsv(), "utf8"));
    await vscode.window.showInformationMessage(`AI Usage Analytics exported CSV to ${uri.fsPath}`);
  }

  private async togglePrivacyMode(): Promise<void> {
    this.privacyMode = !this.privacyMode;
    await vscode.workspace.getConfiguration("aiUsageBubble").update("privacyMode", this.privacyMode, vscode.ConfigurationTarget.Global);
    this.refresh();
    await vscode.window.showInformationMessage(`AI Usage Analytics privacy mode ${this.privacyMode ? "enabled" : "disabled"}.`);
  }
}

class DashboardProvider implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;

  constructor(
    private readonly summary: () => UsageSummary,
    private readonly privacyMode: () => boolean
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    this.refresh();
  }

  revealDashboard(): void {
    this.refresh();
    void vscode.commands.executeCommand("workbench.view.extension.aiUsageBubble");
  }

  refresh(): void {
    if (!this.view) {
      return;
    }
    this.view.webview.html = dashboardHtml(this.summary(), this.privacyMode());
  }
}

function dashboardHtml(summary: UsageSummary, privacyMode: boolean): string {
  const trend = summary.dailyTrend.map((day) => `<div class="bar" style="height:${barHeight(day.totalTokens)}px" title="${escapeHtml(day.date)}: ${finiteNumber(day.totalTokens)} tokens"></div>`).join("");
  const projects = summary.byProject.slice(0, 8).map((bucket) => row(bucket.key, bucket.totalTokens, bucket.estimatedCost)).join("");
  const providers = summary.byProvider.map((bucket) => row(bucket.key, bucket.totalTokens, bucket.estimatedCost)).join("");
  const models = summary.byModel.slice(0, 8).map((bucket) => row(bucket.key, bucket.totalTokens, bucket.estimatedCost)).join("");
  const primaryQuota = summary.quotaWindows[0];
  const weeklyQuota = summary.quotaWindows[1];

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <style>
        body { margin:0; color:var(--vscode-foreground); font-family:var(--vscode-font-family); background:var(--vscode-sideBar-background); }
        main { display:grid; gap:12px; padding:12px; }
        .grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .card { border:1px solid color-mix(in srgb, var(--vscode-foreground) 14%, transparent); border-radius:8px; padding:12px; background:color-mix(in srgb, var(--vscode-foreground) 6%, transparent); }
        .label { color:var(--vscode-descriptionForeground); font-size:11px; text-transform:uppercase; letter-spacing:.04em; }
        .value { margin-top:6px; font-size:20px; font-weight:700; }
        .row { display:flex; justify-content:space-between; gap:8px; padding:7px 0; border-bottom:1px solid color-mix(in srgb, var(--vscode-foreground) 10%, transparent); }
        .row:last-child { border-bottom:0; }
        .name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .meta { color:var(--vscode-descriptionForeground); white-space:nowrap; }
        .bars { display:flex; align-items:end; gap:5px; height:112px; }
        .bar { flex:1; min-width:6px; border-radius:999px 999px 2px 2px; background:#22d3ee; }
        .notice { color:var(--vscode-descriptionForeground); font-size:12px; line-height:1.45; }
      </style>
    </head>
    <body>
      <main>
        <section class="grid">
          ${stat("Today", `${formatTokens(summary.tokensToday)} tok`)}
          ${stat("Cost", `$${summary.costToday.toFixed(2)}`)}
          ${stat(`${primaryQuota?.label ?? "Quota"} left`, quotaValue(primaryQuota?.remainingPercent ?? summary.remainingQuotaPercent))}
          ${stat(`${weeklyQuota?.label ?? "Weekly"} left`, quotaValue(weeklyQuota?.remainingPercent ?? null))}
          ${stat("Context", summary.contextWindowUsedPercent === null ? "n/a" : `${Math.round(summary.contextWindowUsedPercent)}%`)}
        </section>
        <section class="card"><div class="label">Daily trend</div><div class="bars">${trend}</div></section>
        <section class="card"><div class="label">Projects</div>${projects || empty()}</section>
        <section class="card"><div class="label">Providers</div>${providers || empty()}</section>
        <section class="card"><div class="label">Models</div>${models || empty()}</section>
        <p class="notice">${privacyMode ? "Privacy mode is on. Paths are redacted and prompt/code previews are not stored." : "Privacy mode is off. Prompt/code previews are still disabled by default."}</p>
        <p class="notice">Cost and quota are estimates based on local logs and configured rates. Official billing may differ.</p>
      </main>
    </body>
  </html>`;
}

function statusQuotaText(summary: UsageSummary): string {
  if (summary.quotaWindows.length > 0) {
    return summary.quotaWindows
      .slice(0, 2)
      .map((window) => `${window.label} ${Math.round(window.remainingPercent ?? 0)}%`)
      .join(" · ");
  }
  return summary.remainingQuotaPercent === null ? "n/a" : `${Math.round(summary.remainingQuotaPercent)}% quota`;
}

function quotaValue(value: number | null | undefined): string {
  return value === null || value === undefined ? "n/a" : `${Math.round(value)}%`;
}

function stat(label: string, value: string): string {
  return `<div class="card"><div class="label">${escapeHtml(label)}</div><div class="value">${escapeHtml(value)}</div></div>`;
}

function row(name: string, tokens: number, cost: number): string {
  return `<div class="row"><span class="name">${escapeHtml(name)}</span><span class="meta">${formatTokens(tokens)} · $${cost.toFixed(2)}</span></div>`;
}

function barHeight(totalTokens: number): number {
  const value = finiteNumber(totalTokens);
  return Math.max(6, Math.min(100, value / 2000));
}

function finiteNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function empty(): string {
  return `<p class="notice">No local usage events found yet.</p>`;
}

function formatTokens(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}m`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 100) / 10}k`;
  }
  return String(value);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
