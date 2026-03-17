import { Activity, RefreshCw, Key, BarChart2 } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { fetchChannelUsage } from '../lib/api';

function formatCountdown(resetAt) {
  if (!resetAt) return null;
  const diff = resetAt - Date.now();
  if (diff <= 0) return 'Resetting...';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h`;
  }
  return `${h}h ${m}m`;
}

function UsageWindow({ win }) {
  const pct = Math.min(win.usedPercent || 0, 100);
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-cyan';
  const textColor = pct > 80 ? 'text-neon-red' : pct > 50 ? 'text-neon-amber' : 'text-neon-cyan';
  const countdown = formatCountdown(win.resetAt);

  return (
    <div className="mb-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-text-dim tracking-wider">{win.label}</span>
        <div className="flex items-center gap-2">
          {countdown && <span className="text-[10px] text-text-dim">resets {countdown}</span>}
          <span className={`text-[10px] font-semibold ${textColor}`}>{pct}%</span>
        </div>
      </div>
      <div className="progress-bar">
        <div className={`progress-bar-fill ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ProviderCard({ provider }) {
  const windows = provider.windows || [];
  const plan = provider.plan || null;
  const displayName = provider.displayName || provider.provider || 'Unknown';

  return (
    <div className="card p-3 mb-2">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/20 flex items-center justify-center">
            <BarChart2 size={12} className="text-neon-cyan" />
          </div>
          <span className="text-xs font-semibold text-text-primary">{displayName}</span>
        </div>
        {plan && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
            {plan}
          </span>
        )}
      </div>
      {windows.map((win, i) => (
        <UsageWindow key={i} win={win} />
      ))}
      {windows.length === 0 && (
        <p className="text-[10px] text-text-dim">No usage windows</p>
      )}
    </div>
  );
}

function AuthRow({ auth }) {
  const id = auth.id || auth.provider || 'Unknown';
  const provider = auth.provider || id;
  const type = auth.type || 'unknown';
  const typeColor = type === 'oauth' ? 'text-neon-green border-neon-green/20 bg-neon-green/10'
    : type === 'apikey' ? 'text-neon-amber border-neon-amber/20 bg-neon-amber/10'
    : 'text-text-dim border-border bg-elevated';

  return (
    <div className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-elevated/50 transition-colors">
      <div className="flex items-center gap-2">
        <Key size={10} className="text-text-dim" />
        <span className="text-[10px] text-text-secondary font-medium">{provider}</span>
        <span className="text-[10px] text-text-dim">{id !== provider ? `· ${id}` : ''}</span>
      </div>
      <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${typeColor}`}>
        {type}
      </span>
    </div>
  );
}

export default function ChannelUsagePanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchChannelUsage();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [load]);

  const auth = data?.auth || [];
  const usage = data?.usage || {};
  const providers = usage.providers || [];

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity size={14} className="text-neon-cyan" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Channel Usage</h3>
          {providers.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
              {providers.length}
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="text-text-dim hover:text-neon-cyan transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-neon-red/5 border border-neon-red/20">
          <p className="text-[10px] text-neon-red">{error}</p>
        </div>
      )}

      {/* Usage providers */}
      {providers.length > 0 && (
        <div className="mb-3">
          {providers.map((p, i) => (
            <ProviderCard key={p.provider || i} provider={p} />
          ))}
        </div>
      )}

      {/* Auth providers */}
      {auth.length > 0 && (
        <>
          <div className="flex items-center gap-2 mb-2">
            <Key size={10} className="text-text-dim" />
            <span className="text-[10px] text-text-dim tracking-wider uppercase">Auth Providers</span>
          </div>
          <div className="space-y-0.5">
            {auth.map((a, i) => (
              <AuthRow key={a.id || i} auth={a} />
            ))}
          </div>
        </>
      )}

      {providers.length === 0 && auth.length === 0 && !loading && (
        <div className="text-center py-5">
          <Activity size={20} className="text-text-dim mx-auto mb-2" />
          <p className="text-xs text-text-dim">No channel usage data</p>
        </div>
      )}

      {loading && providers.length === 0 && auth.length === 0 && (
        <div className="text-center py-5">
          <RefreshCw size={20} className="text-text-dim mx-auto mb-2 animate-spin" />
          <p className="text-xs text-text-dim">Loading...</p>
        </div>
      )}
    </div>
  );
}
