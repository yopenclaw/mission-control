import { Radio, MessageCircle, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

const CHANNEL_COLORS = {
  line: { bg: 'from-[#06c755]/20 to-[#06c755]/5', text: 'text-[#06c755]', border: 'border-[#06c755]/20', label: 'LINE' },
  telegram: { bg: 'from-[#0088cc]/20 to-[#0088cc]/5', text: 'text-[#0088cc]', border: 'border-[#0088cc]/20', label: 'Telegram' },
  discord: { bg: 'from-[#5865f2]/20 to-[#5865f2]/5', text: 'text-[#5865f2]', border: 'border-[#5865f2]/20', label: 'Discord' },
  slack: { bg: 'from-[#e01e5a]/20 to-[#e01e5a]/5', text: 'text-[#e01e5a]', border: 'border-[#e01e5a]/20', label: 'Slack' },
  whatsapp: { bg: 'from-[#25d366]/20 to-[#25d366]/5', text: 'text-[#25d366]', border: 'border-[#25d366]/20', label: 'WhatsApp' },
};

const DEFAULT_STYLE = { bg: 'from-neon-blue/20 to-neon-blue/5', text: 'text-neon-blue', border: 'border-neon-blue/20', label: '?' };

function ChannelCard({ channelId, channelData, label }) {
  const style = CHANNEL_COLORS[channelId] || { ...DEFAULT_STYLE, label };
  const accounts = channelData.accounts || {};
  const defaultAccount = accounts[channelData.accountId] || accounts.default || channelData;

  const configured = defaultAccount.configured;
  const running = defaultAccount.running;
  const bot = defaultAccount.probe?.bot;
  const lastError = defaultAccount.lastError;
  const tokenSource = defaultAccount.tokenSource;
  const mode = defaultAccount.mode || 'webhook';

  const statusColor = running ? 'text-neon-green' : configured ? 'text-neon-amber' : 'text-neon-red';
  const statusText = running ? 'RUNNING' : configured ? 'READY' : 'NOT CONFIGURED';
  const StatusIcon = running ? CheckCircle2 : configured ? AlertTriangle : XCircle;

  return (
    <div className={`card p-4 border ${style.border} hover:border-opacity-60 transition-all`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${style.bg} flex items-center justify-center`}>
            <MessageCircle size={16} className={style.text} />
          </div>
          <div>
            <h4 className={`text-sm font-semibold ${style.text}`}>{style.label}</h4>
            {bot?.displayName && (
              <p className="text-[10px] text-text-dim">@{bot.displayName}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusIcon size={12} className={statusColor} />
          <span className={`text-[10px] font-semibold ${statusColor}`}>{statusText}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {bot?.basicId && (
          <Detail label="Bot ID" value={bot.basicId} />
        )}
        {bot?.userId && (
          <Detail label="User ID" value={bot.userId.slice(0, 12) + '...'} />
        )}
        <Detail label="Mode" value={mode} />
        <Detail label="Token" value={tokenSource || 'config'} />
      </div>

      {lastError && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-[10px] text-neon-red truncate">{lastError}</p>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] text-text-dim">{label}</span>
      <span className="text-[10px] text-text-secondary font-medium">{value}</span>
    </div>
  );
}

export default function ChannelPanel({ health }) {
  const channels = health?.channels || {};
  const order = health?.channelOrder || Object.keys(channels);
  const labels = health?.channelLabels || {};

  return (
    <div className="animate-slide-up">
      <div className="flex items-center gap-2 mb-3">
        <Radio size={14} className="text-neon-green" />
        <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Channels</h3>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-green/10 text-neon-green border border-neon-green/20">
          {order.length}
        </span>
      </div>
      <div className="space-y-3">
        {order.map((id) => (
          <ChannelCard
            key={id}
            channelId={id}
            channelData={channels[id]}
            label={labels[id] || id}
          />
        ))}
        {order.length === 0 && (
          <div className="card p-6 text-center">
            <Radio size={24} className="text-text-dim mx-auto mb-2" />
            <p className="text-xs text-text-dim">No channels configured</p>
          </div>
        )}
      </div>
    </div>
  );
}
