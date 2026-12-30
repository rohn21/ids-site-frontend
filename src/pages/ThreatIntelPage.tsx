import { useEffect, useState, type FormEvent } from 'react';
import { Database, RefreshCw, Search } from 'lucide-react';
import { api } from '../api/client';
import type { ThreatIntelStats } from '../types/api';

export function ThreatIntelPage() {
  const [stats, setStats] = useState<ThreatIntelStats | null>(null);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<
    { id: number; indicator_type: string; value: string; source: string; threat_type: string; severity: string; confidence: number }[]
  >([]);
  const [searched, setSearched] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState('');

  async function load() {
    setStats(await api.getThreatIntelStats());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    const res = await api.lookupThreatIntel(query.trim());
    setMatches(res.matches);
    setSearched(true);
  }

  async function handleSync(mode: 'baseline' | 'full') {
    setSyncing(true);
    setMsg('');
    try {
      const res = await api.syncThreatIntel(mode);
      setMsg(res.detail);
      await load();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Open-Source Threat Intelligence</h2>
          <p className="text-sm text-slate-400">
            Local zero-API-limit IOC database synced from URLhaus, OpenPhish, ThreatFox, and CISA KEV.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleSync('baseline')}
            disabled={syncing}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-medium"
          >
            Seed Baseline IOCs
          </button>
          <button
            onClick={() => handleSync('full')}
            disabled={syncing}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Feeds...' : 'Sync Live OSS Feeds'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
          {msg}
        </div>
      )}

      <form onSubmit={handleLookup} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Instant local IOC lookup: domain, URL, IP, SHA-256, or CVE-..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium"
        >
          Lookup
        </button>
      </form>

      {searched && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-sm font-semibold text-white">Lookup Matches ({matches.length})</div>
          {matches.length === 0 ? (
            <p className="text-xs text-slate-400">No active indicators matched locally.</p>
          ) : (
            <div className="space-y-2">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono text-cyan-300 mr-2">[{m.indicator_type}]</span>
                    <span className="font-mono text-white break-all">{m.value}</span>
                  </div>
                  <div className="text-slate-400">
                    {m.source} · {m.threat_type} · {m.severity} ({m.confidence}%)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Indicators by Feed ({stats.total_indicators} total)
              </h3>
            </div>
            <div className="space-y-2">
              {stats.by_source.map((s) => (
                <div
                  key={s.source}
                  className="flex justify-between text-xs p-2.5 rounded-lg bg-slate-950 border border-slate-800"
                >
                  <span className="font-mono text-slate-200">{s.source}</span>
                  <span className="font-bold text-cyan-300">{s.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Recent Feed Sync Runs</h3>
            {stats.recent_sync_runs.length === 0 ? (
              <p className="text-xs text-slate-500">No live sync runs executed yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.recent_sync_runs.map((r) => (
                  <div
                    key={r.id}
                    className="flex justify-between text-xs p-2.5 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <span className="font-mono text-slate-200">{r.source}</span>
                    <span
                      className={
                        r.status === 'COMPLETED' ? 'text-emerald-300' : 'text-rose-300'
                      }
                    >
                      {r.status} ({r.records_ingested})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
