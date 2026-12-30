import { useEffect, useState, type FormEvent } from 'react';
import { Shield, User as UserIcon } from 'lucide-react';
import { api } from '../api/client';
import type { AuditLogEntry, ProfileData } from '../types/api';

export function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [username, setUsername] = useState('');
  const [mobile, setMobile] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.getMe().then((p) => {
      setProfile(p);
      setUsername(p.user.username);
      setMobile(p.user.mobile_number);
    });
    api.getAuditLogs().then((res) => setLogs(res.results)).catch(() => {});
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setMsg('');
    const updated = await api.updateProfile({ user: { username, mobile_number: mobile } });
    setProfile(updated);
    setMsg('Profile updated.');
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Account & Security Audit Log</h2>
        <p className="text-sm text-slate-400">
          Manage your account profile and inspect immutable security audit events.
        </p>
      </div>

      {profile && (
        <form
          onSubmit={handleSave}
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-xl space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-400">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-white">{profile.user.email}</div>
              <div className="text-xs text-slate-400 uppercase">Role: {profile.user.role}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Mobile Number</label>
              <input
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
          </div>
          {msg && <div className="text-xs text-emerald-300">{msg}</div>}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium"
          >
            Save Profile
          </button>
        </form>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Security Audit Trail</h3>
        </div>
        <div className="space-y-2">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap justify-between gap-2 text-xs p-2.5 rounded-lg bg-slate-950 border border-slate-800"
            >
              <div>
                <span className="font-mono text-cyan-300 mr-2">{log.action}</span>
                <span className="text-slate-400">
                  {log.resource_type}:{log.resource_id}
                </span>
              </div>
              <div className="text-slate-500 font-mono">
                {log.actor_username || 'anon'} · {new Date(log.created_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
