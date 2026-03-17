import { BarChart3, TrendingUp } from 'lucide-react';

function MiniBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] text-text-dim w-16 shrink-0 text-right">{label}</span>
      <div className="flex-1 progress-bar">
        <div
          className={`progress-bar-fill ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-text-secondary tabular-nums w-14 shrink-0">{formatNum(value)}</span>
    </div>
  );
}

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

function DonutChart({ percentage, color, size = 80 }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percentage / 100) * circ;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-border)" strokeWidth="4" />
        <circle
          cx={size/2} cy={size/2} r={r} fill="none"
          stroke={`var(--color-${color})`}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`text-sm font-bold text-${color} tabular-nums`}>{percentage}%</span>
      </div>
    </div>
  );
}

export default function TokenChart({ status }) {
  const sessions = status?.sessions?.recent || [];
  const defaults = status?.sessions?.defaults || {};

  let totalInput = 0, totalOutput = 0, totalCache = 0, totalTokens = 0;
  for (const s of sessions) {
    totalInput += s.inputTokens || 0;
    totalOutput += s.outputTokens || 0;
    totalCache += s.cacheRead || 0;
    totalTokens += s.totalTokens || 0;
  }

  const contextTokens = defaults.contextTokens || 272000;
  const avgPct = sessions.length > 0
    ? Math.round(sessions.reduce((a, s) => a + (s.percentUsed || 0), 0) / sessions.length)
    : 0;

  const maxVal = Math.max(totalInput, totalOutput, totalCache, 1);

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 size={14} className="text-neon-amber" />
        <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Token Usage</h3>
      </div>

      <div className="flex items-center gap-6 mb-4">
        <DonutChart percentage={avgPct} color={avgPct > 80 ? 'neon-red' : avgPct > 50 ? 'neon-amber' : 'neon-cyan'} />
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-text-dim">Total Tokens</span>
            <span className="text-sm font-bold text-text-primary tabular-nums">{formatNum(totalTokens)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-text-dim">Context Window</span>
            <span className="text-[10px] text-text-secondary tabular-nums">{formatNum(contextTokens)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-text-dim">Model</span>
            <span className="text-[10px] text-neon-purple font-medium">{defaults.model || '—'}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <MiniBar label="Input" value={totalInput} max={maxVal} color="bg-neon-cyan" />
        <MiniBar label="Output" value={totalOutput} max={maxVal} color="bg-neon-green" />
        <MiniBar label="Cache" value={totalCache} max={maxVal} color="bg-neon-purple" />
      </div>
    </div>
  );
}
