import type {
  AIProviderId,
  AIProviderInfo,
  AIScanSummary,
  AITriageResult,
  Asset,
  AuditLogEntry,
  DashboardData,
  Finding,
  FindingStatus,
  PaginatedResponse,
  ProfileData,
  ScanJob,
  ScanType,
  ThreatIntelStats,
  User,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const ACCESS_KEY = 'ids_access_token';
const REFRESH_KEY = 'ids_refresh_token';

export function getAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_KEY);
}

export function setTokens(access: string, refresh: string) {
  sessionStorage.setItem(ACCESS_KEY, access);
  sessionStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = sessionStorage.getItem(REFRESH_KEY);
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      clearTokens();
      return null;
    }
    const data = await res.json();
    if (data.access) {
      sessionStorage.setItem(ACCESS_KEY, data.access);
      if (data.refresh) sessionStorage.setItem(REFRESH_KEY, data.refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.error === 'string') return obj.error;
  if (typeof obj.detail === 'string') return obj.detail;
  const firstKey = Object.keys(obj)[0];
  if (firstKey) {
    const val = obj[firstKey];
    if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${String(val[0])}`;
    if (typeof val === 'string') return `${firstKey}: ${val}`;
  }
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
  retried = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (!options.skipAuth) {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (response.status === 401 && !options.skipAuth && !retried) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, options, true);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(payload, `Request failed (${response.status})`),
      response.status,
      payload
    );
  }
  return payload as T;
}

export const api = {
  login: async (username: string, password: string) => {
    const data = await apiRequest<{ user: User; access_token: string; refresh_token: string }>(
      '/api/auth/login/',
      { method: 'POST', body: JSON.stringify({ username, password }), skipAuth: true }
    );
    setTokens(data.access_token, data.refresh_token);
    return data;
  },

  register: (payload: {
    username: string;
    email: string;
    mobile_number: string;
    password: string;
    confirm_password: string;
  }) =>
    apiRequest<{ detail: string; user: User }>('/api/auth/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),

  logout: async () => {
    const refresh = sessionStorage.getItem(REFRESH_KEY);
    try {
      await apiRequest('/api/auth/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh }),
      });
    } catch {
      // ignore logout errors when token already expired
    } finally {
      clearTokens();
    }
  },

  getMe: () => apiRequest<ProfileData>('/api/auth/me/'),
  updateProfile: (payload: { user?: { username?: string; mobile_number?: string } }) =>
    apiRequest<ProfileData>('/api/auth/user/profile/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getAuditLogs: () => apiRequest<PaginatedResponse<AuditLogEntry>>('/api/auth/audit-logs/'),

  getDashboard: () => apiRequest<DashboardData>('/api/dashboard/'),

  listAssets: () => apiRequest<PaginatedResponse<Asset>>('/api/assets/'),
  createAsset: (payload: {
    name: string;
    asset_type: Asset['asset_type'];
    target: string;
    criticality: Asset['criticality'];
    notes?: string;
  }) => apiRequest<Asset>('/api/assets/', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAsset: (id: number) => apiRequest<void>(`/api/assets/${id}/`, { method: 'DELETE' }),
  verifyAsset: (id: number, method: 'DNS_TXT' | 'HTTP_WELL_KNOWN') =>
    apiRequest<{ verified: boolean; message: string; asset: Asset }>(`/api/assets/${id}/verify/`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    }),
  approveAsset: (id: number) =>
    apiRequest<{ verified: boolean; asset: Asset }>(`/api/assets/${id}/approve/`, {
      method: 'POST',
    }),

  listScans: (params = '') => apiRequest<PaginatedResponse<ScanJob>>(`/api/scans/${params}`),
  getScan: (id: number) => apiRequest<ScanJob>(`/api/scans/${id}/`),
  createScan: (payload: { scan_type: ScanType; target?: string; asset_id?: number; file?: File }) => {
    if (payload.file) {
      const form = new FormData();
      form.append('scan_type', payload.scan_type);
      if (payload.target) form.append('target', payload.target);
      if (payload.asset_id) form.append('asset_id', String(payload.asset_id));
      form.append('uploaded_file', payload.file);
      return apiRequest<ScanJob>('/api/scans/', { method: 'POST', body: form });
    }
    return apiRequest<ScanJob>('/api/scans/', {
      method: 'POST',
      body: JSON.stringify({
        scan_type: payload.scan_type,
        target: payload.target,
        asset_id: payload.asset_id,
      }),
    });
  },
  getScanSarif: (id: number) => apiRequest<Record<string, unknown>>(`/api/scans/${id}/sarif/`),
  getScanHtmlReport: (id: number) => apiRequest<string>(`/api/scans/${id}/report/`),

  listFindings: (params = '') => apiRequest<PaginatedResponse<Finding>>(`/api/findings/${params}`),
  updateFindingStatus: (id: number, status: FindingStatus) =>
    apiRequest<Finding>(`/api/findings/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getAIProviders: () => apiRequest<{ providers: AIProviderInfo[] }>('/api/ai/providers/'),
  triageFinding: (findingId: number, provider: AIProviderId = 'auto', force = false) =>
    apiRequest<AITriageResult>(`/api/ai/findings/${findingId}/triage/`, {
      method: 'POST',
      body: JSON.stringify({ provider, force }),
    }),
  summarizeScan: (scanId: number, provider: AIProviderId = 'auto') =>
    apiRequest<AIScanSummary>(`/api/ai/scans/${scanId}/summary/`, {
      method: 'POST',
      body: JSON.stringify({ provider }),
    }),

  getThreatIntelStats: () => apiRequest<ThreatIntelStats>('/api/threat-intel/stats/'),
  lookupThreatIntel: (q: string) =>
    apiRequest<{
      query: string;
      match_count: number;
      matches: {
        id: number;
        indicator_type: string;
        value: string;
        source: string;
        threat_type: string;
        severity: string;
        confidence: number;
      }[];
    }>(`/api/threat-intel/lookup/?q=${encodeURIComponent(q)}`),
  syncThreatIntel: (mode: 'baseline' | 'full') =>
    apiRequest<{ detail: string }>('/api/threat-intel/sync/', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
};
