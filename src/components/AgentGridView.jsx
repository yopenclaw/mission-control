import { useEffect, useState } from 'react';
import { Bot, Brain, Clock, MapPin, Link2, GitBranch, Zap } from 'lucide-react';
import Avatar from './Avatar';
import AgentDetail from './AgentDetail';
import { fetchAgents, fetchAgentDetail } from '../lib/api';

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

function SectionDivider({ children }) {
  return (
    <div className="flex items-center gap-2 my-2">
      <div className="flex-1 h-px bg-border" />
      <span className="text-[9px] text-text-dim tracking-widest uppercase shrink-0">{children}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function AgentGridCard({ agent, session, detail, onClick }) {
  const s = session || {};
  const agentId = agent.agentId || agent.id;
  const displayName = agent.identityName || agent.name || agentId || 'Unknown';
  const emoji = agent.identityEmoji || agent.emoji || null;
  const model = agent.model || s.model || 'unknown';
  const workspace = detail?.workspace || agent.workspace || null;
  const agentConf = detail?.agentConf || {};
  const bindings = agentConf.bindings ?? agent.bindings ?? null;
  const routes = agentConf.routes || agent.routes || [];
  const cronJobs = detail?.cronJobs || [];

  const pct = s.percentUsed || 0;
  const tokens = s.totalTokens || 0;
  const remaining = s.remainingTokens || 0;
  const cacheRead = s.cacheRead || 0;

  const stateColor = pct > 80 ? 'neon-red' : pct > 50 ? 'neon-amber' : 'neon-green';
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-green';

  // Parse identity fields
  const identityText = detail?.identity || '';
  const nameMatch = identityText.match(/\*\*Name:\*\*\s*(.+)/);
  const creatureMatch = identityText.match(/\*\*Creature:\*\*\s*(.+)/);
  const vibeMatch = identityText.match(/\*\*Vibe:\*\*\s*(.+)/);
  const emojiMatch = identityText.match(/\*\*Emoji:\*\*\s*(.+)/);

  const identityFields = [
    ['Name', nameMatch?.[1]?.trim()],
    ['Creature', creatureMatch?.[1]?.trim()],
    ['Vibe', vibeMatch?.[1]?.trim()],
    ['Emoji', emojiMatch?.[1]?.trim()],
  ].filter(([, v]) => v);

  // Soul preview
  const soulPreview = detail?.soul
    ? detail.soul.replace(/^#+\s*.+\n?/gm, '').trim().slice(0, 150)
    : null;

  const shortWorkspace = workspace
    ? workspace.replace(/^\/home\/[^/]+/, '~')
    : null;

  const heartbeatEvery = agent.heartbeat?.enabled ? agent.heartbeat.every : null;
  const age = s.age ? Math.floor(s.age / 1000) : null;

  return (
    <div
      className="card p-5 hover:border-neon-cyan/30 transition-all cursor-pointer flex flex-col gap-3 animate-slide-up"
      onClick={onClick}
    >
      {/* Header: Avatar + Name + Model + Status */}
      <div className="flex flex-col items-center text-center gap-2">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-neon-cyan/10 to-neon-purple/10 border border-neon-cyan/20 flex items-center justify-center overflow-hidden">
            <Avatar agentId={agentId} emoji={emoji} name={displayName} size={80} />
          </div>
          <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-deep bg-${stateColor} status-dot`} />
        </div>
        <div>
          <div className="flex items-center justify-center gap-1.5 mb-1">
            {emoji && <span className="text-lg leading-none">{emoji}</span>}
            <span className="text-sm font-semibold text-text-primary">{displayName}</span>
            {agent.isDefault && (
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 font-medium shrink-0">
                PRIMARY
              </span>
            )}
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20 font-mono inline-block truncate max-w-full">
            {model}
          </span>
        </div>
      </div>

      {/* Context usage */}
      {tokens > 0 && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-text-dim tracking-widest uppercase">Context</span>
            <span className={`text-[10px] font-semibold text-${stateColor}`}>{pct}%</span>
          </div>
          <div className="progress-bar">
            <div className={`progress-bar-fill ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-1 mt-2">
            <div className="text-center">
              <p className="text-[9px] text-text-dim">Tokens</p>
              <p className="text-[11px] font-semibold text-text-primary tabular-nums">{formatNum(tokens)}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-text-dim">Remaining</p>
              <p className="text-[11px] font-semibold text-neon-green tabular-nums">{formatNum(remaining)}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-text-dim">Cache</p>
              <p className="text-[11px] font-semibold text-neon-purple tabular-nums">{formatNum(cacheRead)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Identity fields */}
      {identityFields.length > 0 && (
        <div>
          <SectionDivider>Identity</SectionDivider>
          <div className="space-y-1">
            {identityFields.map(([label, value]) => (
              <div key={label} className="flex items-start gap-2">
                <span className="text-[9px] text-text-dim tracking-wider uppercase w-14 shrink-0 pt-px">{label}</span>
                <span className="text-[10px] text-text-secondary flex-1 min-w-0 truncate">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Soul preview */}
      {soulPreview && (
        <div>
          <SectionDivider>Soul</SectionDivider>
          <p className="text-[10px] text-text-dim leading-relaxed line-clamp-3">
            {soulPreview}
            {detail.soul.length > 150 && <span className="text-text-dim/50">…</span>}
          </p>
        </div>
      )}

      {/* Cron jobs */}
      {(cronJobs.length > 0 || detail) && (
        <div>
          <SectionDivider>Cron ({cronJobs.length})</SectionDivider>
          {cronJobs.length === 0 ? (
            <p className="text-[10px] text-text-dim italic text-center">No cron jobs</p>
          ) : (
            <div className="space-y-1">
              {cronJobs.slice(0, 3).map((job, i) => (
                <div key={job.id || i} className="flex items-start gap-1.5">
                  <span className="text-text-dim mt-px shrink-0">•</span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-mono text-neon-cyan">{formatSchedule(job.schedule)}</span>
                    {job.id && (
                      <span className="text-[9px] text-text-dim ml-1.5 truncate">— {job.id}</span>
                    )}
                  </div>
                </div>
              ))}
              {cronJobs.length > 3 && (
                <p className="text-[9px] text-text-dim italic">+{cronJobs.length - 3} more</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Info row */}
      <div>
        <SectionDivider>Info</SectionDivider>
        <div className="space-y-1.5">
          {shortWorkspace && (
            <div className="flex items-start gap-1.5">
              <MapPin size={10} className="text-text-dim shrink-0 mt-px" />
              <span className="text-[10px] text-text-dim font-mono truncate flex-1 min-w-0">{shortWorkspace}</span>
            </div>
          )}
          {heartbeatEvery && (
            <div className="flex items-center gap-1.5">
              <Zap size={10} className="text-neon-amber shrink-0" />
              <span className="text-[10px] text-text-dim">
                Heartbeat: <span className="text-neon-amber">{heartbeatEvery}</span>
              </span>
              {age !== null && (
                <span className="text-[10px] text-text-dim ml-1">
                  · Last: <span className="text-text-secondary">{formatAge(age)}</span>
                </span>
              )}
            </div>
          )}
          {bindings !== null && (
            <div className="flex items-center gap-1.5">
              <Link2 size={10} className="text-text-dim shrink-0" />
              <span className="text-[10px] text-text-dim">
                Bindings: <span className="text-text-secondary">{bindings}</span>
              </span>
            </div>
          )}
          {routes.length > 0 && (
            <div className="flex items-start gap-1.5">
              <GitBranch size={10} className="text-text-dim shrink-0 mt-px" />
              <span className="text-[10px] text-text-dim truncate flex-1 min-w-0">
                Route: <span className="text-text-secondary">{routes[0]}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AgentGridView({ health, status }) {
  const healthAgents = health?.agents || [];
  const sessions = status?.sessions?.recent || [];
  const [cliAgents, setCliAgents] = useState([]);
  const [detailMap, setDetailMap] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);

  useEffect(() => {
    fetchAgents().then(setCliAgents).catch(() => {});
    const id = setInterval(() => fetchAgents().then(setCliAgents).catch(() => {}), 60000);
    return () => clearInterval(id);
  }, []);

  // Build merged agent list
  const healthMap = {};
  for (const a of healthAgents) {
    healthMap[a.agentId] = a;
  }

  const mergedAgents = cliAgents.length > 0
    ? cliAgents.map((a) => {
        const agentId = a.id || a.agentId;
        const healthData = healthMap[agentId] || {};
        return { ...healthData, ...a, agentId };
      })
    : healthAgents;

  // Fetch detail for each agent
  useEffect(() => {
    if (mergedAgents.length === 0) return;
    setLoadingDetails(true);
    const ids = mergedAgents.map((a) => a.agentId || a.id).filter(Boolean);
    Promise.all(
      ids.map((id) =>
        fetchAgentDetail(id)
          .then((d) => [id, d])
          .catch(() => [id, null])
      )
    ).then((results) => {
      const map = {};
      for (const [id, d] of results) {
        map[id] = d;
      }
      setDetailMap(map);
      setLoadingDetails(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergedAgents.length, cliAgents.length]);

  const sessionMap = {};
  for (const s of sessions) {
    sessionMap[s.agentId] = s;
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 grid-bg">
        <div className="max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <Brain size={16} className="text-neon-purple" />
            <h2 className="text-sm font-semibold tracking-widest text-text-secondary uppercase">All Agents</h2>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
              {mergedAgents.length}
            </span>
            {loadingDetails && (
              <span className="text-[10px] text-text-dim animate-pulse-soft ml-2">Loading details…</span>
            )}
          </div>

          {mergedAgents.length === 0 ? (
            <div className="card p-12 text-center">
              <Bot size={32} className="text-text-dim mx-auto mb-3" />
              <p className="text-sm text-text-dim">No agents active</p>
              <p className="text-xs text-text-dim mt-1">Agents will appear here once connected</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {mergedAgents.map((agent) => {
                const agentId = agent.agentId || agent.id;
                return (
                  <AgentGridCard
                    key={agentId}
                    agent={agent}
                    session={sessionMap[agentId]}
                    detail={detailMap[agentId] || null}
                    onClick={() => setSelectedAgent({ agent, session: sessionMap[agentId] })}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {selectedAgent && (
        <AgentDetail
          agent={selectedAgent.agent}
          session={selectedAgent.session}
          onClose={() => setSelectedAgent(null)}
        />
      )}
    </>
  );
}
