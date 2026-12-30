import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Globe, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { Asset, User } from '../types/api';

export function AssetsPage({ user }: { user: User }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [name, setName] = useState('');
  const [assetType, setAssetType] = useState<Asset['asset_type']>('DOMAIN');
  const [target, setTarget] = useState('');
  const [criticality, setCriticality] = useState<Asset['criticality']>('MEDIUM');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await api.listAssets();
    setAssets(res.results);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.createAsset({ name, asset_type: assetType, target, criticality });
      setName('');
      setTarget('');
      setMessage('Asset registered. Verify ownership via DNS TXT or .well-known before active scanning.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create asset');
    }
  }

  async function handleVerify(id: number, method: 'DNS_TXT' | 'HTTP_WELL_KNOWN') {
    setError('');
    setMessage('');
    try {
      const res = await api.verifyAsset(id, method);
      setMessage(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    }
  }

  async function handleApprove(id: number) {
    setError('');
    await api.approveAsset(id);
    setMessage('Asset approved by administrator.');
    await load();
  }

  async function handleDelete(id: number) {
    await api.deleteAsset(id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Asset Inventory & Ownership Verification</h2>
        <p className="text-sm text-slate-400">
          Active port and web exposure scans require verified ownership via DNS TXT or HTTP well-known token.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs text-slate-400 mb-1">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Production Web"
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Type</label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as Asset['asset_type'])}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="DOMAIN">Domain</option>
            <option value="URL">Web URL</option>
            <option value="IP">IP Address</option>
            <option value="GIT_REPO">Git Repository</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Target</label>
          <input
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="example.com"
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Criticality</label>
          <select
            value={criticality}
            onChange={(e) => setCriticality(e.target.value as Asset['criticality'])}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Register Asset
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
          {message}
        </div>
      )}

      <div className="space-y-3">
        {assets.length === 0 ? (
          <div className="p-8 bg-slate-900 border border-slate-800 rounded-xl text-center text-sm text-slate-500">
            No assets registered yet.
          </div>
        ) : (
          assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-cyan-400" />
                  <div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      {asset.name}
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {asset.asset_type}
                      </span>
                      {asset.is_verified ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified ({asset.verification_method})
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Unverified
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">{asset.target}</div>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(asset.id)}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {!asset.is_verified && asset.asset_type !== 'GIT_REPO' && (
                <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-2">
                  <div className="text-slate-300 font-medium">Ownership Verification Token:</div>
                  <code className="block p-2 rounded bg-slate-900 text-cyan-300 break-all">
                    {asset.verification_token}
                  </code>
                  <div className="text-slate-400">
                    Option 1 (DNS TXT): Add TXT record on <code className="text-slate-200">{asset.dns_txt_record_name}</code>
                    <br />
                    Option 2 (HTTP): Host token at <code className="text-slate-200">{asset.well_known_url}</code>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => handleVerify(asset.id, 'DNS_TXT')}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-600/30"
                    >
                      Verify DNS TXT
                    </button>
                    <button
                      onClick={() => handleVerify(asset.id, 'HTTP_WELL_KNOWN')}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-600/30"
                    >
                      Verify HTTP Well-Known
                    </button>
                    {user.role === 'admin' && (
                      <button
                        onClick={() => handleApprove(asset.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 inline-flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Admin Approve
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
