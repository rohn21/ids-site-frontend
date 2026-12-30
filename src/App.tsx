import { useEffect, useState } from 'react';
import {
  Activity,
  Database,
  FileText,
  Globe,
  LogOut,
  Radar,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { api, getAccessToken } from './api/client';
import { AssetsPage } from './pages/AssetsPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { FindingsPage } from './pages/FindingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { ScannerPage } from './pages/ScannerPage';
import { ThreatIntelPage } from './pages/ThreatIntelPage';
import type { User } from './types/api';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'scanner', label: 'Scan Launcher', icon: Radar },
  { id: 'findings', label: 'Findings & AI', icon: ShieldAlert },
  { id: 'assets', label: 'Assets & Verify', icon: Globe },
  { id: 'threat-intel', label: 'Threat Intel', icon: Database },
  { id: 'reports', label: 'Reports & SARIF', icon: FileText },
  { id: 'profile', label: 'Account & Audit', icon: UserIcon },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    if (!getAccessToken()) {
      setCheckingAuth(false);
      return;
    }
    api
      .getMe()
      .then((profile) => setUser(profile.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setActiveTab('dashboard');
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Initializing AegisIDS Security Console...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className="w-64 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-white tracking-tight">AegisIDS</div>
            <div className="text-[11px] text-slate-400">OSS AI Security v1.0</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-white truncate">{user.username}</div>
            <div className="text-slate-400 truncate">{user.email}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
        {activeTab === 'scanner' && <ScannerPage />}
        {activeTab === 'findings' && <FindingsPage />}
        {activeTab === 'assets' && <AssetsPage user={user} />}
        {activeTab === 'threat-intel' && <ThreatIntelPage />}
        {activeTab === 'reports' && <ReportsPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </main>
    </div>
  );
}
