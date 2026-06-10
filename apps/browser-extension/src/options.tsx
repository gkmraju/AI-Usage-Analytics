import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { Save } from "lucide-react";
import { getLocalEndpoint, getLocalToken, setLocalEndpoint, setLocalToken } from "./api.js";
import "./styles.css";

function Options(): JSX.Element {
  const [endpoint, setEndpoint] = useState("http://127.0.0.1:43142/api/summary");
  const [token, setToken] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void getLocalEndpoint().then(setEndpoint);
    void getLocalToken().then(setToken);
  }, []);

  async function save(): Promise<void> {
    await setLocalEndpoint(endpoint);
    await setLocalToken(token.trim());
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-50">
      <section className="mx-auto grid max-w-xl gap-5 rounded-lg border border-white/12 bg-white/10 p-5 shadow-2xl shadow-black/30">
        <div>
          <h1 className="text-xl font-semibold">AI Usage Analytics Options</h1>
          <p className="mt-1 text-sm text-zinc-400">The extension only talks to a local endpoint on this computer.</p>
        </div>
        <label className="grid gap-2">
          <span className="text-sm font-medium">Local summary endpoint</span>
          <input
            className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-cyan-300"
            onChange={(event) => setEndpoint(event.target.value)}
            value={endpoint}
          />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium">Local API token</span>
          <input
            className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-cyan-300"
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste ~/.ai-usage-analytics/token"
            type="password"
            value={token}
          />
        </label>
        <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-cyan-200" onClick={save} type="button">
          <Save className="h-4 w-4" />
          {saved ? "Saved" : "Save"}
        </button>
        <p className="text-xs leading-5 text-zinc-400">
          Browser extensions cannot safely read arbitrary local assistant logs directly. Keep the desktop/local service running, paste the local API token from ~/.ai-usage-analytics/token, and this extension will display its local-only summary.
        </p>
      </section>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Options />
  </React.StrictMode>
);
