import { useEffect, useState } from 'react';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { VerdictBadge } from '../components/Badges';
import type { ScanJob } from '../types/api';

export function ReportsPage() {
  const [scans, setScans] = useState<ScanJob[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listScans();
      setScans(res.results);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function downloadSarif(id: number) {
    const sarif = await api.getScanSarif(id);
    const blob = new Blob([JSON.stringify(sarif, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ids-scan-${id}.sarif.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function openReport(id: number) {
    const html = await api.getScanHtmlReport(id);
    const blob = new Blob([html], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Scan History & Compliance Reports</h2>
          <p className="text-sm text-slate-400">
            Export industry-standard SARIF 2.1.0 artifacts (GitHub Security / SIEM) or printable HTML/PDF reports.
          </p>
        </div>
        <button
          onClick={load}
          className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-xs flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-400">Loading scan history...</div>
        ) : scans.length === 0 ? (
          <div className="p-8 text-sm text-slate-500 text-center">No scans available yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-400 bg-slate-950/70 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Verdict</th>
                  <th className="py-3 px-4">Findings</th>
                  <th className="py-3 px-4">Engines</th>
                  <th className="py-3 px-4">Exports</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {scans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">#{scan.id}</td>
                    <td className="py-3 px-4 font-mono text-xs text-cyan-300">{scan.scan_type}</td>
                    <td className="py-3 px-4 text-slate-200 max-w-xs truncate">{scan.target}</td>
                    <td className="py-3 px-4">
                      <VerdictBadge verdict={scan.verdict} />
                    </td>
                    <td className="py-3 px-4 text-slate-300">{scan.findings_count}</td>
                    <td className="py-3 px-4 text-xs text-slate-400">
                      {scan.engines_used.join(', ') || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => downloadSarif(scan.id)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" /> SARIF
                        </button>
                        <button
                          onClick={() => openReport(scan.id)}
                          className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-xs text-cyan-300 inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3" /> Report
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
