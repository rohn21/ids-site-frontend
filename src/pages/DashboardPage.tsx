import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { VerdictBadge } from '../components/Badges';
import type { DashboardData } from '../types/api';

const SEV_COLORS: Record<string, string> = {
  CRITICAL: '#f43f5e',
  HIGH: '#f97316',
  MEDIUM: '#f59e0b',
  LOW: '#38bdf8',
  INFO: '#64748b',
};

const VERDICT_COLORS: Record<string, string> = {
  SAFE: '#10b981',
  SUSPICIOUS: '#f59e0b',
  VULNERABLE: '#f97316',
  MALICIOUS: '#f43f5e',
  UNKNOWN: '#64748b',
};

export function DashboardPage({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await api.getDashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="text-slate-400 p-8 text-sm">Loading security telemetry...</div>;
  }
  if (error || !data) {
    return (
      <div className="p-6 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-sm">
        {error || 'No data available.'}
      </div>
    );
  }

  const sevChartData = Object.entries(data.severity_distribution).map(([name, value]) => ({
    name,
    value,
  }));
  const verdictChartData = Object.entries(data.verdict_distribution).map(([name, value]) => ({
    name,
    value,
  }));

  const kpis = [
    { label: 'Total Scans', value: data.totals.scans, icon: Activity, color: 'text-cyan-400' },
    {
      label: 'Open Findings',
      value: data.totals.open_findings,
      icon: AlertTriangle,
      color: 'text-amber-400',
    },
    {
      label: 'Critical / High Open',
      value: data.totals.critical_high_open,
      icon: ShieldAlert,
      color: 'text-rose-400',
    },
    {
      label: 'CISA KEV Matches',
      value: data.totals.kev_findings,
      icon: ShieldAlert,
      color: 'text-red-400',
    },
    {
      label: 'Verified Assets',
      value: `${data.totals.verified_assets}/${data.totals.assets}`,
      icon: Globe,
      color: 'text-emerald-400',
    },
    {
      label: 'Local Threat IOCs',
      value: data.totals.threat_indicators,
      icon: Database,
      color: 'text-indigo-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Security Posture Dashboard</h2>
          <p className="text-sm text-slate-400">
            Real-time open-source attack surface, malware triage, and vulnerability telemetry.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-sm flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button
            onClick={() => onNavigate('scanner')}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium"
          >
            + Launch New Scan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <div className="text-2xl font-bold text-white mt-2">{kpi.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Open Findings by Severity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sevChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {sevChartData.map((entry) => (
                    <Cell key={entry.name} fill={SEV_COLORS[entry.name] || '#38bdf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Scan Verdicts</h3>
          {verdictChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
              Run your first scan to populate verdict metrics.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={verdictChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {verdictChartData.map((entry) => (
                      <Cell key={entry.name} fill={VERDICT_COLORS[entry.name] || '#38bdf8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recent Scan Activity</h3>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs text-cyan-400 hover:text-cyan-300"
            >
              View all reports →
            </button>
          </div>
          {data.recent_scans.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No scans recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Target</th>
                    <th className="py-2 pr-3">Verdict</th>
                    <th className="py-2 pr-3">Findings</th>
                    <th className="py-2">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.recent_scans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono text-xs text-cyan-300">
                        {scan.scan_type}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-200 max-w-xs truncate">
                        {scan.target}
                      </td>
                      <td className="py-2.5 pr-3">
                        <VerdictBadge verdict={scan.verdict} />
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{scan.findings_count}</td>
                      <td className="py-2.5 text-slate-400 text-xs">
                        {scan.duration_ms ? `${scan.duration_ms} ms` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">Open-Source Scanner Engines</h3>
          </div>
          <div className="space-y-2.5">
            {Object.entries(data.engine_capabilities).map(([name, cap]) => (
              <div
                key={name}
                className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-950 border border-slate-800"
              >
                <span className="font-mono text-slate-200">{name}</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                    cap.available
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {cap.mode}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
