import { Bot, Brain, Zap, Clock, ChevronRight, MapPin, GitBranch, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAgents } from '../lib/api';
import Avatar from './Avatar';
import AgentDetail from './AgentDetail';

function AgentCard({ agent, session, onClick }) {
  const s = session || {};
  // CLI fields take priority; fallback to session/health RPC data
  const displayName = agent.identityName || agent.name || agent.agentId || agent.id || 'Unknown';
  const emoji = agent.identityEmoji || agent.emoji || null;
  const model = agent.model || s.model || 'unknown';
  const workspace = agent.workspace || null;
  const bindings = agent.bindings ?? null;
  const routes = agent.routes || [];
  const isDefault = agent.isDefault ?? false;

  // Session/health RPC data
  const pct = s.percentUsed || 0;
  const tokens = s.totalTokens || 0;
  const remaining = s.remainingTokens || 0;
  const age = s.age ? Math.floor(s.age / 1000) : null;

  const stateColor = pct > 80 ? 'neon-red' : pct > 50 ? 'neon-amber' : 'neon-green';
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-green';

  const shortWorkspace = workspace
    ? workspace.replace(/^\/home\/[^/]+/, '~').slice(-32)
    : null;

  return (
    <div className="card p-4 hover:border-neon-cyan/30 transition-all group cursor-pointer" onClick={onClick}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-cyan/10 to-neon-purple/10 border border-neon-cyan/20 flex items-center justify-center overflow-hidden">
              <Avatar agentId={agent.agentId || agent.id} emoji={emoji} name={displayName} size={40} />
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-deep bg-${stateColor}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text-primary">
                {displayName}
              </span>
              {isDefault && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 font-medium">
                  PRIMARY
                </span>
              )}
            </div>
            <p className="text-[10px] text-text-dim mt-0.5 font-mono truncate max-w-[180px]">{model}</p>
          </div>
        </div>
        <ChevronRight size={14} className="text-text-dim group-hover:text-neon-cyan transition-colors mt-1" />
      </div>

      {/* Context usage bar (from session RPC) */}
      {tokens > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] text-text-dim tracking-wider">CONTEXT</span>
            <span className={`text-[10px] font-semibold text-${stateColor}`}>{pct}%</span>
          </div>
          <div className="progress-bar">
            <div className={`progress-bar-fill ${barColor}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* CLI info: workspace + bindings + routes */}
      <div className="space-y-1.5">
        {shortWorkspace && (
          <div className="flex items-center gap-1.5">
            <MapPin size={10} className="text-text-dim shrink-0" />
            <span className="text-[10px] text-text-dim font-mono truncate">{shortWorkspace}</span>
          </div>
        )}
        {bindings !== null && (
          <div className="flex items-center gap-1.5">
            <Link2 size={10} className="text-text-dim shrink-0" />
            <span className="text-[10px] text-text-dim">
              <span className="text-text-secondary">{bindings}</span> binding{bindings !== 1 ? 's' : ''}
            </span>
          </div>
        )}
        {routes.length > 0 && (
          <div className="flex items-start gap-1.5">
            <GitBranch size={10} className="text-text-dim shrink-0 mt-0.5" />
            <span className="text-[10px] text-text-dim truncate">{routes[0]}</span>
          </div>
        )}
      </div>

      {/* Stats row (from session RPC) */}
      {tokens > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border">
          <div className="text-center">
            <p className="text-[10px] text-text-dim">Tokens</p>
            <p className="text-xs font-semibold text-text-primary tabular-nums">{formatNum(tokens)}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-text-dim">Remaining</p>
            <p className="text-xs font-semibold text-neon-green tabular-nums">{formatNum(remaining)}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-text-dim">Cache</p>
            <p className="text-xs font-semibold text-neon-purple tabular-nums">{formatNum(s.cacheRead || 0)}</p>
          </div>
        </div>
      )}

      {/* Heartbeat (from health RPC) */}
      {agent.heartbeat?.enabled && (
        <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
          <Zap size={10} className="text-neon-amber" />
          <span className="text-[10px] text-text-dim">
            Heartbeat: <span className="text-neon-amber">{agent.heartbeat.every}</span>
          </span>
          {age !== null && (
            <>
              <span className="text-text-dim">|</span>
              <Clock size={10} className="text-text-dim" />
              <span className="text-[10px] text-text-dim">
                Last: <span className="text-text-secondary">{formatAge(age)}</span>
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

function formatAge(secs) {
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m`;
  return `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
}

export default function AgentPanel({ health, status }) {
  const healthAgents = health?.agents || [];
  const sessions = status?.sessions?.recent || [];
  const [cliAgents, setCliAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);

  useEffect(() => {
    fetchAgents().then(setCliAgents).catch(() => {});
    const id = setInterval(() => fetchAgents().then(setCliAgents).catch(() => {}), 60000);
    return () => clearInterval(id);
  }, []);

  const sessionMap = {};
  for (const s of sessions) {
    sessionMap[s.agentId] = s;
  }

  // Merge CLI agents with health RPC agents
  // CLI agents are the primary source; merge health agent data (heartbeat etc.) by id
  const healthMap = {};
  for (const a of healthAgents) {
    healthMap[a.agentId] = a;
  }

  // Use CLI agents as base if available, otherwise fall back to health agents
  const mergedAgents = cliAgents.length > 0
    ? cliAgents.map((a) => {
        const agentId = a.id || a.agentId;
        const healthData = healthMap[agentId] || {};
        return { ...healthData, ...a, agentId };
      })
    : healthAgents;

  return (
    <>
      <div className="animate-slide-up">
        <div className="flex items-center gap-2 mb-3">
          <Brain size={14} className="text-neon-purple" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Agents</h3>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
            {mergedAgents.length}
          </span>
        </div>
        <div className="space-y-3">
          {mergedAgents.map((agent) => {
            const agentId = agent.id || agent.agentId;
            return (
              <AgentCard
                key={agentId}
                agent={agent}
                session={sessionMap[agentId]}
                onClick={() => setSelectedAgent({ agent, session: sessionMap[agentId] })}
              />
            );
          })}
          {mergedAgents.length === 0 && (
            <div className="card p-6 text-center">
              <Bot size={24} className="text-text-dim mx-auto mb-2" />
              <p className="text-xs text-text-dim">No agents active</p>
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
