import { Zap, MessageSquare, Clock, Gauge } from 'lucide-react';

function MetricCard({ icon: Icon, label, value, sub, color, glowClass }) {
  return (
    <div className={`card p-4 box-glow-${color.replace('neon-', '')}`}>
      <div className="flex items-center justify-between mb-2">
        <div className={`w-8 h-8 rounded-lg bg-${color}/10 flex items-center justify-center`}>
          <Icon size={14} className={`text-${color}`} />
        </div>
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full bg-${color}/10 text-${color} border border-${color}/20 font-medium tracking-wider`}>
          LIVE
        </span>
      </div>
      <p className={`text-2xl font-bold text-${color} ${glowClass} tabular-nums leading-none mt-3`}>{value}</p>
      <p className="text-[10px] text-text-dim mt-1 tracking-wider uppercase">{label}</p>
      {sub && <p className="text-[10px] text-text-dim mt-0.5">{sub}</p>}
    </div>
  );
}

export default function MetricCards({ health, status }) {
  const sessions = status?.sessions?.recent || [];
  const agents = health?.agents || [];
  const channels = health?.channelOrder || [];

  let totalTokens = 0;
  let avgLatency = health?.durationMs || 0;
  for (const s of sessions) {
    totalTokens += s.totalTokens || 0;
  }

  const formatTokens = (n) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  };

  return (
    <div className="grid grid-cols-4 gap-3 animate-slide-up">
      <MetricCard
        icon={Zap}
        label="Active Agents"
        value={agents.length}
        sub={`${sessions.length} sessions`}
        color="neon-cyan"
        glowClass="glow-cyan"
      />
      <MetricCard
        icon={MessageSquare}
        label="Channels"
        value={channels.length}
        sub="connected"
        color="neon-green"
        glowClass="glow-green"
      />
      <MetricCard
        icon={Gauge}
        label="Total Tokens"
        value={formatTokens(totalTokens)}
        sub={`${sessions.length} session(s)`}
        color="neon-purple"
        glowClass="glow-purple"
      />
      <MetricCard
        icon={Clock}
        label="Latency"
        value={`${avgLatency}ms`}
        sub="gateway health"
        color="neon-amber"
        glowClass="glow-amber"
      />
    </div>
  );
}
