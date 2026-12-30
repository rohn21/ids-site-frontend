import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { api } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import type {
  AIProviderId,
  AIProviderInfo,
  Finding,
  FindingStatus,
  Severity,
} from '../types/api';

const STATUSES: FindingStatus[] = ['OPEN', 'TRIAGED', 'FALSE_POSITIVE', 'ACCEPTED_RISK', 'RESOLVED'];
const SEVERITIES: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

export function FindingsPage() {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [kevOnly, setKevOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<Finding | null>(null);
  const [providers, setProviders] = useState<AIProviderInfo[]>([]);
  const [aiProvider, setAiProvider] = useState<AIProviderId>('auto');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (severityFilter) params.set('severity', severityFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (kevOnly) params.set('is_kev', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    try {
      const res = await api.listFindings(query);
      setFindings(res.results);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [severityFilter, statusFilter, kevOnly]);

  useEffect(() => {
    api.getAIProviders().then((res) => setProviders(res.providers)).catch(() => {});
  }, []);

  async function handleStatusChange(finding: Finding, newStatus: FindingStatus) {
    const updated = await api.updateFindingStatus(finding.id, newStatus);
    setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    if (selected?.id === updated.id) setSelected(updated);
  }

  async function handleRunAITriage(force = false) {
    if (!selected) return;
    setAiBusy(true);
    setAiError('');
    try {
      const triage = await api.triageFinding(selected.id, aiProvider, force);
      const updated: Finding = { ...selected, ai_triage: triage };
      setSelected(updated);
      setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI triage failed');
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Findings Explorer & AI Triage</h2>
          <p className="text-sm text-slate-400">
            Deduplicated findings across all engines with multi-provider AI Copilot remediation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
          >
            <option value="">All Severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={kevOnly}
              onChange={(e) => setKevOnly(e.target.checked)}
              className="accent-rose-500"
            />
            CISA KEV Only
          </label>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-400">Loading findings...</div>
        ) : findings.length === 0 ? (
          <div className="p-8 text-sm text-slate-500 text-center">No matching findings.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-400 bg-slate-950/70 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Finding</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Engine</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {findings.map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => {
                      setSelected(f);
                      setAiError('');
                    }}
                    className="hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <SeverityBadge severity={f.severity} isKev={f.is_kev} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{f.title}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        {f.cwe_id || f.cve_id || f.rule_id}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-cyan-300 max-w-xs truncate">
                      {f.affected_resource}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-400">{f.scanner_engine}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Inspect / AI
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 flex justify-end">
          <div className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1.5">
                <SeverityBadge severity={selected.severity} isKev={selected.is_kev} />
                <h3 className="text-lg font-bold text-white">{selected.title}</h3>
                <p className="text-xs font-mono text-slate-400">
                  {selected.rule_id} · {selected.cwe_id} {selected.cve_id} · {selected.mitre_attack_id}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">
                Triage Status: <StatusBadge status={selected.status} />
              </div>
              <select
                value={selected.status}
                onChange={(e) => handleStatusChange(selected, e.target.value as FindingStatus)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 text-sm">
              <div className="text-xs uppercase font-semibold text-slate-400">Description</div>
              <p className="text-slate-200">{selected.description}</p>
              <div className="text-xs text-slate-400">
                Affected Resource: <code className="text-cyan-300">{selected.affected_resource}</code>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-indigo-950/35 border border-indigo-500/30 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
                  <Sparkles className="w-4 h-4" /> AI Security Copilot Triage
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={aiProvider}
                    onChange={(e) => setAiProvider(e.target.value as AIProviderId)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                  >
                    <option value="auto">Auto (Fallback Chain)</option>
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} {p.configured ? '✓' : '(no key)'}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRunAITriage(true)}
                    disabled={aiBusy}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium"
                  >
                    {aiBusy ? 'Triaging...' : selected.ai_triage ? 'Re-run AI' : 'Run AI Triage'}
                  </button>
                </div>
              </div>

              {aiError && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                  {aiError}
                </div>
              )}

              {selected.ai_triage ? (
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-indigo-300/90">
                    <span>
                      Provider: <strong>{selected.ai_triage.provider_used}</strong> ({selected.ai_triage.model_used})
                    </span>
                    <span>·</span>
                    <span>
                      False Positive Likelihood: <strong>{selected.ai_triage.false_positive_likelihood}</strong>
                    </span>
                  </div>
                  {selected.ai_triage.fallback_reason && (
                    <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300">
                      Offline heuristic fallback used (configure GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, NVIDIA_API_KEY, or Ollama for live LLM output).
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-white mb-1">Executive Summary</div>
                    <p className="text-slate-300">{selected.ai_triage.executive_summary}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-white mb-1">Technical Impact</div>
                    <p className="text-slate-300">{selected.ai_triage.technical_impact}</p>
                  </div>
                  {selected.ai_triage.remediation_steps.length > 0 && (
                    <div>
                      <div className="font-semibold text-white mb-1">Remediation Steps</div>
                      <ol className="list-decimal list-inside space-y-1 text-slate-300">
                        {selected.ai_triage.remediation_steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {selected.ai_triage.code_or_config_fix && (
                    <div>
                      <div className="font-semibold text-white mb-1">Suggested Config / Code Fix</div>
                      <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 overflow-x-auto font-mono">
                        {selected.ai_triage.code_or_config_fix}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Choose Gemini, Groq, OpenRouter, NVIDIA NIM, or Ollama and run structured, prompt-injection-guarded triage.
                </p>
              )}
            </div>

            <div>
              <div className="text-xs uppercase font-semibold text-slate-400 mb-1.5">
                Structured Evidence
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 overflow-x-auto font-mono">
                {JSON.stringify(selected.evidence, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
