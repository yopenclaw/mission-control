import { Activity, Radio, Clock, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function TopBar({ health, status, lastUpdate, onRefresh }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const ok = health?.ok;
  const version = status?.runtimeVersion || '—';
  const time = new Date(now).toLocaleTimeString('en-US', { hour12: false });
  const date = new Date(now).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const ago = lastUpdate ? Math.floor((now - lastUpdate) / 1000) : null;

  return (
    <header className="h-12 flex items-center justify-between px-5 border-b border-border bg-abyss/80 backdrop-blur-sm z-50 shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-void font-bold text-sm">
            OC
          </div>
          <span className="text-sm font-semibold text-text-primary tracking-wider">MISSION CONTROL</span>
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span className="text-text-dim">v{version}</span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2">
          <div className={`status-dot ${ok ? 'bg-neon-green text-neon-green' : 'bg-neon-red text-neon-red'}`} />
          <span className={`text-xs font-medium ${ok ? 'text-neon-green glow-green' : 'text-neon-red glow-red'}`}>
            {ok ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        <div className="h-4 w-px bg-border" />

        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <Radio size={12} className="text-neon-cyan" />
          <span>{ago !== null ? `${ago}s ago` : '—'}</span>
        </div>

        <button
          onClick={onRefresh}
          className="p-1.5 rounded-md hover:bg-elevated text-text-secondary hover:text-neon-cyan transition-colors"
        >
          <RefreshCw size={13} />
        </button>

        <div className="h-4 w-px bg-border" />

        <div className="flex items-center gap-2 text-xs">
          <Clock size={12} className="text-neon-amber" />
          <span className="text-neon-amber glow-amber font-medium tabular-nums">{time}</span>
          <span className="text-text-dim">{date}</span>
        </div>
      </div>
    </header>
  );
}
