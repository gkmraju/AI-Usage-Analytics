import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { UsageSummary } from "@ai-usage-bubble/core";
import { Bubble, Dashboard } from "@ai-usage-bubble/ui";
import { mockSummary } from "./mockSummary.js";

export function App(): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<UsageSummary>(mockSummary);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadSummary().then(setSummary).catch(() => setSummary(mockSummary));
    }, 2000);

    void loadSummary().then(setSummary).catch(() => setSummary(mockSummary));
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-transparent p-3" data-tauri-drag-region>
      <div className={expanded ? "h-[calc(100vh-1.5rem)] overflow-hidden rounded-2xl" : "w-[320px]"}>
        {expanded ? (
          <div className="h-full overflow-auto rounded-2xl border border-white/15 shadow-2xl shadow-black/40">
            <div className="sticky top-0 z-10 p-3">
              <Bubble expanded={expanded} onToggle={() => setExpanded(false)} summary={summary} />
            </div>
            <Dashboard compact summary={summary} />
          </div>
        ) : (
          <Bubble expanded={expanded} onToggle={() => setExpanded(true)} summary={summary} />
        )}
      </div>
    </div>
  );
}

async function loadSummary(): Promise<UsageSummary> {
  if (!("__TAURI_INTERNALS__" in window)) {
    try {
      const response = await fetch("http://127.0.0.1:43142/api/summary", {
        headers: localApiHeaders(),
        cache: "no-store"
      });
      if (!response.ok) {
        throw new Error(`Local service returned ${response.status}`);
      }
      return (await response.json()) as UsageSummary;
    } catch {
      return mockSummary;
    }
  }

  return invoke<UsageSummary>("usage_summary");
}

function localApiHeaders(): HeadersInit {
  const token = localApiToken();
  return token ? { Accept: "application/json", "X-AI-Usage-Token": token } : { Accept: "application/json" };
}

function localApiToken(): string | null {
  const queryToken = new URLSearchParams(window.location.search).get("token")?.trim();
  if (queryToken) {
    window.localStorage.setItem("aiUsageAnalyticsToken", queryToken);
    window.history.replaceState(null, "", window.location.pathname);
    return queryToken;
  }
  return window.localStorage.getItem("aiUsageAnalyticsToken");
}
