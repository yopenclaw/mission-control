import { Heart } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

export default function HeartbeatMonitor({ health }) {
  const [beats, setBeats] = useState(() => Array(40).fill(0.2));
  const intervalRef = useRef(null);
  const ok = health?.ok;

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setBeats((prev) => {
        const next = [...prev.slice(1)];
        if (ok) {
          const base = 0.3 + Math.random() * 0.15;
          const spike = Math.random() > 0.85 ? 0.7 + Math.random() * 0.3 : base;
          next.push(spike);
        } else {
          next.push(0.05 + Math.random() * 0.05);
        }
        return next;
      });
    }, 150);
    return () => clearInterval(intervalRef.current);
  }, [ok]);

  const w = 100 / beats.length;

  return (
    <div className="card p-4 animate-slide-up overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Heart size={14} className={ok ? 'text-neon-green animate-pulse-soft' : 'text-neon-red'} />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Heartbeat</h3>
        </div>
        <span className={`text-[10px] font-semibold ${ok ? 'text-neon-green' : 'text-neon-red'}`}>
          {health?.heartbeatSeconds ? `${health.heartbeatSeconds / 60}m interval` : '—'}
        </span>
      </div>
      <div className="h-16 flex items-end gap-px">
        {beats.map((val, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm transition-all duration-150"
            style={{
              height: `${val * 100}%`,
              background: ok
                ? `linear-gradient(to top, rgba(0,255,136,${0.2 + val * 0.6}), rgba(0,229,255,${0.1 + val * 0.4}))`
                : `rgba(255,51,85,${0.2 + val * 0.3})`,
              boxShadow: val > 0.6
                ? `0 0 8px rgba(0,255,136,${val * 0.4})`
                : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}
