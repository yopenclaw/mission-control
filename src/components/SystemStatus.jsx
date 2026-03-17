import { Server, Cpu, HardDrive, Wifi, Shield } from 'lucide-react';

export default function SystemStatus({ health, presence }) {
  const p = presence?.[0] || {};
  const ok = health?.ok;

  const items = [
    {
      icon: Server,
      label: 'GATEWAY',
      value: ok ? 'ACTIVE' : 'DOWN',
      color: ok ? 'neon-green' : 'neon-red',
      detail: p.host || '—',
    },
    {
      icon: Cpu,
      label: 'PLATFORM',
      value: p.platform?.split(' ')[0]?.toUpperCase() || '—',
      color: 'neon-cyan',
      detail: p.modelIdentifier || '—',
    },
    {
      icon: Wifi,
      label: 'NETWORK',
      value: p.ip || '—',
      color: 'neon-blue',
      detail: p.deviceFamily || '—',
    },
    {
      icon: Shield,
      label: 'MODE',
      value: p.mode?.toUpperCase() || '—',
      color: 'neon-purple',
      detail: `v${p.version || '—'}`,
    },
  ];

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <HardDrive size={14} className="text-neon-cyan" />
        <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">System</h3>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg bg-${item.color}/10 flex items-center justify-center`}>
              <item.icon size={14} className={`text-${item.color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-dim tracking-widest">{item.label}</span>
                <span className={`text-[10px] font-semibold text-${item.color} glow-${item.color.replace('neon-', '')}`}>
                  {item.value}
                </span>
              </div>
              <p className="text-[10px] text-text-dim truncate">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
