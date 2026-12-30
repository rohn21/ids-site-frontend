import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  FileCode2,
  FileSearch,
  FileText,
  Globe,
  Radar,
  Shield,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { SeverityBadge, VerdictBadge } from '../components/Badges';
import type { AIProviderId, AIProviderInfo, AIScanSummary, Asset, ScanJob, ScanType } from '../types/api';

const SCAN_TABS: { id: ScanType; label: string; desc: string; icon: typeof Globe; active?: boolean }[] = [
  {
    id: 'URL_INTEL',
    label: 'URL & Domain Intel',
    desc: 'Passive DNS, SPF/DMARC, RDAP, and local URLhaus / OpenPhish / ThreatFox threat feeds.',
    icon: Globe,
  },
  {
    id: 'FILE_MALWARE',
    label: 'File Malware Triage',
    desc: 'Zero-trust local ClamAV, YARA rules, entropy, magic-byte spoofing, and hash-only intel.',
    icon: FileSearch,
  },
  {
    id: 'WEB_EXPOSURE',
    label: 'Web, TLS & Ports',
    desc: 'Active TLS/X.509 audit, security headers, sensitive files, Nmap/ports & Nuclei templates.',
    icon: Radar,
    active: true,
  },
  {
    id: 'REPO_SECURITY',
    label: 'Repo & Supply Chain',
    desc: 'Secret detection (Gitleaks/builtin), Dockerfile IaC checks & free OSV.dev dependency CVEs.',
    icon: FileCode2,
  },
];

export function ScannerPage() {
  const [scanType, setScanType] = useState<ScanType>('URL_INTEL');
  const [target, setTarget] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [providers, setProviders] = useState<AIProviderInfo[]>([]);
  const [aiProvider, setAiProvider] = useState<AIProviderId>('auto');

  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScanJob | null>(null);
  const [aiSummary, setAiSummary] = useState<AIScanSummary | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    api.listAssets().then((res) => setAssets(res.results)).catch(() => {});
    api.getAIProviders().then((res) => setProviders(res.providers)).catch(() => {});
  }, []);

  async function handleRunScan(e: FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setAiSummary(null);
    setRunning(true);
    try {
      const scan = await api.createScan({
        scan_type: scanType,
        target: target.trim() || undefined,
        asset_id: selectedAssetId ? Number(selectedAssetId) : undefined,
        file: file || undefined,
      });
      setResult(scan);
      if (scan.ai_summary) setAiSummary(scan.ai_summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setRunning(false);
    }
  }

  async function handleAISummary() {
    if (!result) return;
    setAiLoading(true);
    setError('');
    try {
      const summary = await api.summarizeScan(result.id, aiProvider);
      setAiSummary(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI summary failed');
    } finally {
      setAiLoading(false);
    }
  }

  async function downloadSarif(scanId: number) {
    const sarif = await api.getScanSarif(scanId);
    const blob = new Blob([JSON.stringify(sarif, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan-${scanId}.sarif.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function openHtmlReport(scanId: number) {
    const html = await api.getScanHtmlReport(scanId);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const currentTab = SCAN_TABS.find((t) => t.id === scanType)!;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Security Scan Launcher</h2>
        <p className="text-sm text-slate-400">
          100% open-source scanning engines with built-in SSRF protection and domain ownership enforcement.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {SCAN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === scanType;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setScanType(tab.id);
                setError('');
                setFile(null);
              }}
              className={`text-left p-4 rounded-xl border transition ${
                active
                  ? 'bg-cyan-500/10 border-cyan-500/60 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <Icon className={`w-5 h-5 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-400">
                  {tab.active ? 'Active' : 'Passive'}
                </span>
              </div>
              <div className="font-semibold text-sm">{tab.label}</div>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{tab.desc}</p>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleRunScan}
        className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">{currentTab.label}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{currentTab.desc}</p>
          </div>
          {currentTab.active && (
            <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Requires verified asset or allowlist
            </span>
          )}
        </div>

        {scanType === 'FILE_MALWARE' ? (
          <div className="border-2 border-dashed border-slate-700 rounded-xl p-6 text-center bg-slate-950/60">
            <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
            <p className="text-sm text-slate-200 mb-2">
              {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : 'Select a file to inspect locally'}
            </p>
            <p className="text-xs text-slate-500 mb-3">
              Zero-trust guarantee: files are analyzed locally and never uploaded to VirusTotal.
            </p>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-600 file:text-white hover:file:bg-cyan-500"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {scanType === 'REPO_SECURITY'
                  ? 'Public HTTPS Git Repository URL (or upload a ZIP archive below)'
                  : 'Target URL or Domain'}
              </label>
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={
                  scanType === 'REPO_SECURITY'
                    ? 'https://github.com/org/repo.git'
                    : scanType === 'WEB_EXPOSURE'
                    ? 'https://scanme.nmap.org'
                    : 'https://example.com'
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
              />
            </div>

            {scanType !== 'REPO_SECURITY' ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Or Pick Registered Asset
                </label>
                <select
                  value={selectedAssetId}
                  onChange={(e) => {
                    setSelectedAssetId(e.target.value);
                    const found = assets.find((a) => String(a.id) === e.target.value);
                    if (found) setTarget(found.target);
                  }}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
                >
                  <option value="">-- Custom target --</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.is_verified ? 'Verified' : 'Unverified'})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Or Upload Source ZIP
                </label>
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-300 file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={running}
            className="px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-medium transition"
          >
            {running ? 'Running Open-Source Engines...' : `Run ${currentTab.label}`}
          </button>
        </div>
      </form>

      {result && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-white">Scan #{result.id} Result</h3>
                <VerdictBadge verdict={result.verdict} />
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {result.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Target: <span className="text-slate-200 font-mono">{result.target}</span> · Engines:{' '}
                <span className="text-cyan-300">{result.engines_used.join(', ') || 'none'}</span> ·{' '}
                {result.duration_ms ?? 0} ms
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as AIProviderId)}
                className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
              >
                <option value="auto">AI: Auto Fallback</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} {p.configured ? '✓' : '(no key)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAISummary}
                disabled={aiLoading}
                className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Analyzing...' : 'AI Executive Summary'}
              </button>
              <button
                type="button"
                onClick={() => downloadSarif(result.id)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> SARIF 2.1
              </button>
              <button
                type="button"
                onClick={() => openHtmlReport(result.id)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          {aiSummary && (
            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> AI Security Summary ({aiSummary.provider_used} / {aiSummary.model_used})
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200">
                  Risk: {aiSummary.risk_posture}
                </span>
              </div>
              <p className="text-sm text-slate-200">{aiSummary.executive_summary}</p>
              {aiSummary.top_priorities.length > 0 && (
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-0.5">
                  {aiSummary.top_priorities.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {result.error_message && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {result.error_message}
            </div>
          )}

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">
              Findings ({result.findings?.length ?? 0})
            </h4>
            {!result.findings || result.findings.length === 0 ? (
              <div className="p-5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
                No security findings detected by the configured open-source engines.
              </div>
            ) : (
              <div className="space-y-3">
                {result.findings.map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <SeverityBadge severity={f.severity} isKev={f.is_kev} />
                        <span className="font-semibold text-sm text-white">{f.title}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-400">
                        {f.cwe_id || f.cve_id || f.rule_id}
                        {f.cvss_score ? ` · CVSS ${f.cvss_score}` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{f.description}</p>
                    <div className="text-xs text-slate-400">
                      Resource: <code className="text-cyan-300">{f.affected_resource}</code>
                    </div>
                    {f.remediation && (
                      <div className="text-xs text-emerald-300/90 pt-1">
                        Remediation: {f.remediation}
                      </div>
                    )}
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
