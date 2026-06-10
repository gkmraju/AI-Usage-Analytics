import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { ExternalLink, PlugZap, Settings } from "lucide-react";
import { Dashboard, formatCost, formatTokens } from "@ai-usage-bubble/ui";
import type { UsageSummary } from "@ai-usage-bubble/core";
import { getLocalToken, loadSummary } from "./api.js";
import { mockSummary } from "./mockSummary.js";
import "./styles.css";

function Popup(): JSX.Element {
  const [summary, setSummary] = useState<UsageSummary>(mockSummary);
  const [connected, setConnected] = useState(false);
  const [endpoint, setEndpoint] = useState("");

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(timer);
  }, []);

  async function refresh(): Promise<void> {
    const result = await loadSummary();
    setSummary(result.summary);
    setConnected(result.connected);
    setEndpoint(result.endpoint);
  }

  return (
    <main className="w-[390px] overflow-hidden bg-zinc-950 text-zinc-50">
      <section className="border-b border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.25),transparent_36%),#09090b] p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-semibold">AI Usage Analytics</h1>
            <p className="text-xs text-zinc-400">{connected ? "Connected to local service" : "Mock preview, local service offline"}</p>
          </div>
          <button className="rounded-lg border border-white/15 bg-white/10 p-2 hover:bg-white/15" onClick={() => chrome.runtime.openOptionsPage()} title="Options" type="button">
            <Settings className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Today" value={`${formatTokens(summary.tokensToday)} tok`} />
          <Stat label="Cost" value={formatCost(summary.costToday)} />
          <Stat label="Quota" value={summary.remainingQuotaPercent === null ? "n/a" : `${Math.round(summary.remainingQuotaPercent)}%`} />
        </div>
      </section>
      <section className="max-h-[470px] overflow-auto">
        <Dashboard compact summary={summary} />
      </section>
      <footer className="grid gap-2 border-t border-white/10 p-3 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <PlugZap className={connected ? "h-4 w-4 text-emerald-300" : "h-4 w-4 text-amber-300"} />
          <span className="truncate">{endpoint}</span>
        </div>
        <button className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-zinc-100 hover:bg-white/15" onClick={openDashboard} type="button">
          <ExternalLink className="h-4 w-4" />
          Open local dashboard
        </button>
      </footer>
    </main>
  );
}

async function openDashboard(): Promise<void> {
  const token = await getLocalToken();
  const url = token ? `http://127.0.0.1:1420/?token=${encodeURIComponent(token)}` : "http://127.0.0.1:1420/";
  await chrome.tabs.create({ url });
}

function Stat({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="rounded-lg border border-white/10 bg-white/10 p-2">
      <div className="text-[10px] uppercase tracking-wide text-zinc-400">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold">{value}</div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>
);
