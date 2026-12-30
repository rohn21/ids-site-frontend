export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
export type FindingStatus = 'OPEN' | 'TRIAGED' | 'FALSE_POSITIVE' | 'ACCEPTED_RISK' | 'RESOLVED';
export type ScanType = 'URL_INTEL' | 'FILE_MALWARE' | 'WEB_EXPOSURE' | 'REPO_SECURITY';
export type Verdict = 'SAFE' | 'SUSPICIOUS' | 'VULNERABLE' | 'MALICIOUS' | 'UNKNOWN';
export type AIProviderId = 'auto' | 'gemini' | 'groq' | 'openrouter' | 'nvidia' | 'ollama';

export interface User {
  id: number;
  username: string;
  email: string;
  mobile_number: string;
  role: 'admin' | 'user';
  is_active: boolean;
  created_at: string;
}

export interface ProfileData {
  id: number;
  profile_pic: string | null;
  user: User;
  is_email_verified: boolean;
}

export interface Asset {
  id: number;
  owner: number;
  owner_username: string;
  name: string;
  asset_type: 'DOMAIN' | 'URL' | 'IP' | 'GIT_REPO';
  target: string;
  hostname: string;
  criticality: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  verification_token: string;
  verification_method: string;
  is_verified: boolean;
  verified_at: string | null;
  dns_txt_record_name: string;
  well_known_url: string;
  notes: string;
  created_at: string;
}

export interface AITriageResult {
  executive_summary: string;
  technical_impact: string;
  false_positive_likelihood: 'LOW' | 'MEDIUM' | 'HIGH';
  false_positive_checks: string[];
  remediation_steps: string[];
  code_or_config_fix: string;
  references: string[];
  provider_used: string;
  model_used: string;
  fallback_reason?: string;
  generated_at: string;
}

export interface AIScanSummary {
  executive_summary: string;
  risk_posture: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  top_priorities: string[];
  quick_wins: string[];
  provider_used: string;
  model_used: string;
  fallback_reason?: string;
  generated_at: string;
}

export interface Finding {
  id: number;
  scan_job: number;
  scan_target: string;
  scan_type: ScanType;
  fingerprint: string;
  scanner_engine: string;
  rule_id: string;
  category: string;
  title: string;
  severity: Severity;
  cvss_score: number | null;
  cwe_id: string;
  cve_id: string;
  mitre_attack_id: string;
  is_kev: boolean;
  affected_resource: string;
  description: string;
  remediation: string;
  evidence: Record<string, unknown>;
  status: FindingStatus;
  ai_triage: AITriageResult | null;
  created_at: string;
  updated_at: string;
}

export interface ScanJob {
  id: number;
  owner: number;
  owner_username: string;
  asset: number | null;
  scan_type: ScanType;
  target: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  verdict: Verdict;
  engines_used: string[];
  findings_count: number;
  duration_ms: number | null;
  error_message: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  summary?: Record<string, unknown>;
  ai_summary?: AIScanSummary | null;
  findings?: Finding[];
}

export interface DashboardData {
  totals: {
    scans: number;
    open_findings: number;
    critical_high_open: number;
    kev_findings: number;
    assets: number;
    verified_assets: number;
    threat_indicators: number;
  };
  severity_distribution: Record<Severity, number>;
  verdict_distribution: Record<string, number>;
  scan_type_distribution: Record<string, number>;
  top_categories: { category: string; count: number }[];
  daily_trend: { date: string; verdict: string; count: number }[];
  engine_capabilities: Record<string, { available: boolean; mode: string }>;
  recent_scans: ScanJob[];
}

export interface AIProviderInfo {
  id: string;
  label: string;
  model: string;
  configured: boolean;
  is_local: boolean;
  is_default: boolean;
}

export interface ThreatIntelStats {
  total_indicators: number;
  by_source: { source: string; count: number }[];
  by_type: { indicator_type: string; count: number }[];
  recent_sync_runs: {
    id: number;
    source: string;
    status: string;
    records_ingested: number;
    error_message: string;
    started_at: string;
  }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AuditLogEntry {
  id: number;
  actor_username: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
