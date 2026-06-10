import { BarChart3, BatteryMedium, CalendarClock, Database, Download, Gauge } from "lucide-react";
import type React from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { UsageSummary } from "@ai-usage-bubble/core";
import { formatCost, formatTokens } from "./utils.js";

export interface DashboardProps {
  summary: UsageSummary;
  onExportCsv?: () => void;
  compact?: boolean;
}

export function Dashboard({ summary, onExportCsv, compact = false }: DashboardProps): JSX.Element {
  const primaryQuota = summary.quotaWindows[0];
  const weeklyQuota = summary.quotaWindows[1];

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.22),transparent_28%),linear-gradient(135deg,#09090b,#101014_55%,#071012)] text-zinc-50">
      <main className="mx-auto grid w-full max-w-6xl gap-4 p-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">AI Usage Analytics</h1>
            <p className="text-sm text-zinc-400">Local-only usage estimates from coding assistant logs</p>
          </div>
          {onExportCsv ? (
            <button className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm hover:bg-white/15" onClick={onExportCsv} type="button">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          ) : null}
        </header>

        <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat icon={<Database className="h-4 w-4" />} label="Today" value={formatTokens(summary.tokensToday)} />
          <Stat icon={<BarChart3 className="h-4 w-4" />} label="This week" value={formatTokens(summary.tokensWeek)} />
          <Stat icon={<Gauge className="h-4 w-4" />} label="Context" value={formatPercent(summary.contextWindowUsedPercent)} />
          <Stat icon={<Download className="h-4 w-4" />} label="Estimated cost" value={formatCost(summary.costToday)} />
          <Stat icon={<BatteryMedium className="h-4 w-4" />} label={`${primaryQuota?.label ?? "Quota"} left`} value={formatPercent(primaryQuota?.remainingPercent ?? summary.remainingQuotaPercent)} />
          <Stat icon={<CalendarClock className="h-4 w-4" />} label={`${weeklyQuota?.label ?? "Weekly"} left`} value={formatPercent(weeklyQuota?.remainingPercent ?? null)} />
        </section>

        <section className={`grid gap-4 ${compact ? "" : "lg:grid-cols-[1.4fr_1fr]"}`}>
          <GlassPanel title="Daily trend">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.dailyTrend}>
                  <defs>
                    <linearGradient id="tokens" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} width={42} />
                  <Tooltip contentStyle={{ background: "#18181b", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }} />
                  <Area type="monotone" dataKey="totalTokens" stroke="#22d3ee" fill="url(#tokens)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassPanel>

          <GlassPanel title="Project leaderboard">
            <BucketList buckets={summary.byProject.slice(0, 6)} />
          </GlassPanel>
        </section>

        <section className={`grid gap-4 ${compact ? "" : "lg:grid-cols-3"}`}>
          <GlassPanel title="Providers">
            <BucketList buckets={summary.byProvider} />
          </GlassPanel>
          <GlassPanel title="Models">
            <BucketList buckets={summary.byModel.slice(0, 6)} />
          </GlassPanel>
          <GlassPanel title="Sessions">
            <div className="grid gap-2">
              {summary.sessions.slice(0, 6).map((session) => (
                <div className="rounded-lg border border-white/10 bg-white/5 p-2" key={session.sessionId}>
                  <div className="truncate text-sm font-medium">{session.model ?? session.provider}</div>
                  <div className="text-xs text-zinc-400">{formatTokens(session.totalTokens)} · {formatCost(session.estimatedCost)}</div>
                </div>
              ))}
            </div>
          </GlassPanel>
        </section>
      </main>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }): JSX.Element {
  return (
    <div className="rounded-lg border border-white/12 bg-white/10 p-4 shadow-xl shadow-black/20 backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between text-zinc-400">
        <span className="text-xs uppercase tracking-wide">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}

function GlassPanel({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="rounded-lg border border-white/12 bg-white/10 p-4 shadow-xl shadow-black/20 backdrop-blur-xl">
      <h2 className="mb-3 text-sm font-medium text-zinc-200">{title}</h2>
      {children}
    </section>
  );
}

function BucketList({ buckets }: { buckets: { key: string; totalTokens: number; estimatedCost: number }[] }): JSX.Element {
  const max = Math.max(...buckets.map((bucket) => bucket.totalTokens), 1);
  return (
    <div className="grid gap-3">
      {buckets.map((bucket) => (
        <div className="grid gap-1" key={bucket.key}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-zinc-200">{bucket.key}</span>
            <span className="shrink-0 text-zinc-400">{formatTokens(bucket.totalTokens)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-cyan-300" style={{ width: `${Math.max(3, (bucket.totalTokens / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatPercent(value: number | null | undefined): string {
  return value === null || value === undefined ? "n/a" : `${Math.round(value)}%`;
}
