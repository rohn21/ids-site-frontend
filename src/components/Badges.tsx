import type { FindingStatus, Severity, Verdict } from '../types/api';

const SEV_STYLES: Record<Severity, string> = {
  CRITICAL: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  HIGH: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  MEDIUM: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  LOW: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  INFO: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
};

const VERDICT_STYLES: Record<Verdict, string> = {
  SAFE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  SUSPICIOUS: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  VULNERABLE: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  MALICIOUS: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  UNKNOWN: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

const STATUS_STYLES: Record<FindingStatus, string> = {
  OPEN: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  TRIAGED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  FALSE_POSITIVE: 'bg-slate-600/20 text-slate-300 border-slate-500/30',
  ACCEPTED_RISK: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  RESOLVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export function SeverityBadge({ severity, isKev }: { severity: Severity; isKev?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${SEV_STYLES[severity]}`}>
        {severity}
      </span>
      {isKev && (
        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-rose-600 text-white">
          CISA KEV
        </span>
      )}
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${VERDICT_STYLES[verdict]}`}>
      {verdict}
    </span>
  );
}

export function StatusBadge({ status }: { status: FindingStatus }) {
  return (
    <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${STATUS_STYLES[status]}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
