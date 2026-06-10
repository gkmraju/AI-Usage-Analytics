import { motion } from "framer-motion";
import { Activity, ChevronDown, ShieldCheck } from "lucide-react";
import type { UsageSummary } from "@ai-usage-bubble/core";
import { formatCost, formatTokens } from "./utils.js";

export interface BubbleProps {
  summary: UsageSummary;
  expanded: boolean;
  onToggle: () => void;
}

export function Bubble({ summary, expanded, onToggle }: BubbleProps): JSX.Element {
  const quota = summary.remainingQuotaPercent ?? 100;
  const context = summary.contextWindowUsedPercent ?? 0;
  const quotaText = formatQuotaWindows(summary.quotaWindows, quota);

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      className="group w-full select-none rounded-full border border-white/20 bg-zinc-950/70 px-4 py-3 text-left text-white shadow-2xl shadow-cyan-950/30 backdrop-blur-2xl transition hover:border-white/35"
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-cyan-300 text-zinc-950">
          <Activity className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">
            AI {Math.round(context)}% · {formatCost(summary.costToday)}
          </div>
          <div className="truncate text-xs text-zinc-300">
            {formatTokens(summary.tokensToday)} tok today · {quotaText}
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-zinc-300 transition ${expanded ? "rotate-180" : ""}`} />
      </div>
      {expanded ? (
        <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-white/8 p-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <MiniStat label="today" value={formatTokens(summary.tokensToday)} />
            <MiniStat label="week" value={formatTokens(summary.tokensWeek)} />
            <MiniStat label="cost" value={formatCost(summary.costToday)} />
          </div>
          <div className="flex items-center justify-between text-xs text-zinc-300">
            <span>Local-only estimates</span>
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
          </div>
        </div>
      ) : null}
    </motion.button>
  );
}

function MiniStat({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="rounded-xl bg-white/10 px-2 py-2">
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-zinc-400">{label}</div>
    </div>
  );
}

function formatQuotaWindows(windows: { label: string; remainingPercent: number | null }[], fallback: number): string {
  if (windows.length > 0) {
    return windows
      .slice(0, 2)
      .map((window) => `${window.label} ${Math.round(window.remainingPercent ?? 0)}% left`)
      .join(" · ");
  }
  return `${Math.round(fallback)}% quota left`;
}
