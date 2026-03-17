import { useEffect, useState } from 'react';
import { X, User, Brain, Zap, Clock, MapPin, Link2, GitBranch, ChevronRight } from 'lucide-react';
import Avatar from './Avatar';
import { fetchAgentDetail } from '../lib/api';

function SectionHeader({ children, color = 'cyan' }) {
  const colorClass = color === 'purple' ? 'text-neon-purple border-neon-purple/30' : 'text-neon-cyan border-neon-cyan/30';
  return (
    <h3 className={`text-[10px] font-semibold tracking-widest uppercase mb-3 pb-1.5 border-b ${colorClass}`}>
      {children}
    </h3>
  );
}

function MarkdownBlock({ content }) {
  if (!content) return <p className="text-[11px] text-text-dim italic">Not available</p>;
  return (
    <pre className="text-[11px] text-text-secondary font-mono whitespace-pre-wrap leading-relaxed bg-surface/50 rounded-lg p-3 border border-border overflow-x-auto">
      {content}
    </pre>
  );
}

function TokenBar({ pct, color = 'cyan' }) {
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-green';
  return (
    <div className="progress-bar mt-1">
      <div className={`progress-bar-fill ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

function formatSchedule(schedule) {
  if (!schedule) return '—';
  if (typeof schedule === 'string') return schedule;
  if (typeof schedule === 'object') {
    const expr = schedule.expr || schedule.cron || JSON.stringify(schedule);
    const tz = schedule.tz ? ` (${schedule.tz})` : '';
    return `${expr}${tz}`;
  }
  return String(schedule);
}

function formatNum(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

function formatAge(secs) {
  if (!secs) return '—';
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m`;
  return `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
}

export default function AgentDetail({ agent, session, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const agentId = agent.agentId || agent.id;
  const displayName = agent.identityName || agent.name || agentId || 'Unknown';
  const emoji = agent.identityEmoji || agent.emoji || null;
  const model = agent.model || session?.model || 'unknown';
  const s = session || {};

  useEffect(() => {
    setLoading(true);
    fetchAgentDetail(agentId).then((d) => {
      setDetail(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [agentId]);

  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const tabs = ['overview', 'identity', 'soul', 'cron', 'sessions'];

  const agentConf = detail?.agentConf || {};
  const cronJobs = detail?.cronJobs || [];
  const workspace = detail?.workspace || agent.workspace || null;
  const bindings = agentConf.bindings ?? agent.bindings ?? null;
  const routes = agentConf.routes || agent.routes || [];

  const pct = s.percentUsed || 0;
  const tokens = s.totalTokens || 0;
  const remaining = s.remainingTokens || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backdropFilter: 'blur(8px)', backgroundColor: 'rgba(0,0,0,0.7)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col card border-neon-cyan/20 shadow-2xl"
        style={{ animation: 'slideUp 0.2s ease-out' }}
      >
        {/* Header */}
        <div className="flex items-center gap-4 p-5 border-b border-border shrink-0">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-neon-cyan/10 to-neon-purple/10 border border-neon-cyan/20 flex items-center justify-center overflow-hidden shrink-0">
            <Avatar agentId={agentId} emoji={emoji} name={displayName} size={80} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {emoji && <span className="text-xl">{emoji}</span>}
              <h2 className="text-base font-semibold text-text-primary truncate">{displayName}</h2>
              {agent.isDefault && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 font-medium shrink-0">
                  PRIMARY
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20 font-mono">
                {model}
              </span>
              <span className="text-[10px] text-text-dim font-mono">{agentId}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-text-dim hover:text-text-primary hover:bg-surface transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3 pb-0 border-b border-border shrink-0 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-[10px] font-semibold tracking-widest uppercase px-3 py-1.5 rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? 'text-neon-cyan border-neon-cyan bg-neon-cyan/5'
                  : 'text-text-dim border-transparent hover:text-text-secondary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <span className="text-xs text-text-dim animate-pulse-soft">Loading agent data...</span>
            </div>
          ) : (
            <>
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <SectionHeader color="cyan">Agent Info</SectionHeader>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-surface/50 rounded-lg p-3 border border-border">
                      <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Agent ID</p>
                      <p className="text-xs font-mono text-text-primary">{agentId}</p>
                    </div>
                    <div className="bg-surface/50 rounded-lg p-3 border border-border">
                      <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Model</p>
                      <p className="text-xs font-mono text-neon-purple truncate">{model}</p>
                    </div>
                    {workspace && (
                      <div className="col-span-2 bg-surface/50 rounded-lg p-3 border border-border">
                        <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Workspace</p>
                        <p className="text-xs font-mono text-text-secondary break-all">
                          {workspace.replace(/^\/home\/[^/]+/, '~')}
                        </p>
                      </div>
                    )}
                    {bindings !== null && (
                      <div className="bg-surface/50 rounded-lg p-3 border border-border">
                        <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Bindings</p>
                        <p className="text-xs text-text-primary">{bindings}</p>
                      </div>
                    )}
                    {routes.length > 0 && (
                      <div className="bg-surface/50 rounded-lg p-3 border border-border">
                        <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Routes</p>
                        {routes.map((r, i) => (
                          <p key={i} className="text-xs font-mono text-text-secondary truncate">{r}</p>
                        ))}
                      </div>
                    )}
                  </div>

                  {tokens > 0 && (
                    <>
                      <SectionHeader color="purple">Context Usage</SectionHeader>
                      <div className="bg-surface/50 rounded-lg p-3 border border-border">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] text-text-dim tracking-wider">CONTEXT WINDOW</span>
                          <span className={`text-[10px] font-semibold ${pct > 80 ? 'text-neon-red' : pct > 50 ? 'text-neon-amber' : 'text-neon-green'}`}>
                            {pct}%
                          </span>
                        </div>
                        <TokenBar pct={pct} />
                        <div className="grid grid-cols-3 gap-3 mt-3">
                          <div className="text-center">
                            <p className="text-[9px] text-text-dim">Total Tokens</p>
                            <p className="text-xs font-semibold text-text-primary tabular-nums">{formatNum(tokens)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[9px] text-text-dim">Remaining</p>
                            <p className="text-xs font-semibold text-neon-green tabular-nums">{formatNum(remaining)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[9px] text-text-dim">Cache Read</p>
                            <p className="text-xs font-semibold text-neon-purple tabular-nums">{formatNum(s.cacheRead || 0)}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {agentConf && Object.keys(agentConf).length > 0 && (
                    <>
                      <SectionHeader color="cyan">Agent Config</SectionHeader>
                      <MarkdownBlock content={JSON.stringify(agentConf, null, 2)} />
                    </>
                  )}
                </div>
              )}

              {/* Identity Tab */}
              {activeTab === 'identity' && (
                <div className="space-y-4">
                  <SectionHeader color="cyan">Identity</SectionHeader>
                  {detail?.identity ? (
                    <>
                      {/* Parsed fields */}
                      {(() => {
                        const text = detail.identity;
                        const nameMatch = text.match(/\*\*Name:\*\*\s*(.+)/);
                        const creatureMatch = text.match(/\*\*Creature:\*\*\s*(.+)/);
                        const vibeMatch = text.match(/\*\*Vibe:\*\*\s*(.+)/);
                        const emojiMatch = text.match(/\*\*Emoji:\*\*\s*(.+)/);
                        const fields = [
                          ['Name', nameMatch?.[1]?.trim()],
                          ['Creature', creatureMatch?.[1]?.trim()],
                          ['Vibe', vibeMatch?.[1]?.trim()],
                          ['Emoji', emojiMatch?.[1]?.trim()],
                        ].filter(([, v]) => v);
                        if (fields.length === 0) return null;
                        return (
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            {fields.map(([label, value]) => (
                              <div key={label} className="bg-surface/50 rounded-lg p-3 border border-border">
                                <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">{label}</p>
                                <p className="text-xs text-text-primary">{value}</p>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                      <MarkdownBlock content={detail.identity} />
                    </>
                  ) : (
                    <p className="text-[11px] text-text-dim italic">IDENTITY.md not found</p>
                  )}
                </div>
              )}

              {/* Soul Tab */}
              {activeTab === 'soul' && (
                <div className="space-y-4">
                  <SectionHeader color="purple">Soul</SectionHeader>
                  <MarkdownBlock content={detail?.soul} />
                  {detail?.user && (
                    <>
                      <SectionHeader color="cyan">User Context</SectionHeader>
                      <MarkdownBlock content={detail.user} />
                    </>
                  )}
                  {detail?.heartbeat && (
                    <>
                      <SectionHeader color="cyan">Heartbeat</SectionHeader>
                      <MarkdownBlock content={detail.heartbeat} />
                    </>
                  )}
                </div>
              )}

              {/* Cron Tab */}
              {activeTab === 'cron' && (
                <div className="space-y-4">
                  <SectionHeader color="cyan">Cron Jobs</SectionHeader>
                  {cronJobs.length === 0 ? (
                    <div className="text-center py-8">
                      <Clock size={24} className="text-text-dim mx-auto mb-2" />
                      <p className="text-xs text-text-dim">No cron jobs for this agent</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {cronJobs.map((job, i) => (
                        <div key={job.id || i} className="bg-surface/50 rounded-lg p-3 border border-border">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-text-primary truncate">{job.id || `Job ${i + 1}`}</p>
                              <p className="text-[10px] font-mono text-neon-cyan mt-0.5">{formatSchedule(job.schedule)}</p>
                              {job.prompt && (
                                <p className="text-[10px] text-text-dim mt-1 truncate">{job.prompt}</p>
                              )}
                            </div>
                            <div className="shrink-0">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${
                                job.enabled === false
                                  ? 'bg-neon-red/10 text-neon-red border-neon-red/20'
                                  : 'bg-neon-green/10 text-neon-green border-neon-green/20'
                              }`}>
                                {job.enabled === false ? 'DISABLED' : 'ACTIVE'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sessions Tab */}
              {activeTab === 'sessions' && (
                <div className="space-y-4">
                  <SectionHeader color="purple">Active Sessions</SectionHeader>
                  {session ? (
                    <div className="space-y-2">
                      <div className="bg-surface/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-semibold text-text-primary">Current Session</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${
                            pct > 80 ? 'bg-neon-red/10 text-neon-red border-neon-red/20'
                            : pct > 50 ? 'bg-neon-amber/10 text-neon-amber border-neon-amber/20'
                            : 'bg-neon-green/10 text-neon-green border-neon-green/20'
                          }`}>
                            {pct}% CONTEXT
                          </span>
                        </div>
                        <TokenBar pct={pct} />
                        <div className="grid grid-cols-2 gap-3 mt-3">
                          <div>
                            <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Tokens Used</p>
                            <p className="text-xs font-semibold text-text-primary tabular-nums">{formatNum(tokens)}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Remaining</p>
                            <p className="text-xs font-semibold text-neon-green tabular-nums">{formatNum(remaining)}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Cache Read</p>
                            <p className="text-xs font-semibold text-neon-purple tabular-nums">{formatNum(s.cacheRead || 0)}</p>
                          </div>
                          {s.age && (
                            <div>
                              <p className="text-[9px] text-text-dim tracking-wider uppercase mb-1">Age</p>
                              <p className="text-xs font-semibold text-text-secondary tabular-nums">
                                {formatAge(Math.floor(s.age / 1000))}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Brain size={24} className="text-text-dim mx-auto mb-2" />
                      <p className="text-xs text-text-dim">No active session data</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
