import { Activity, Clock, Layers, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import TranscriptViewer from './TranscriptViewer';

function SessionRow({ session, index, onClick }) {
  const pct = session.percentUsed || 0;
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-cyan';
  const dotColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-green';
  const age = session.age ? Math.floor(session.age / 1000) : null;

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-elevated/50 transition-colors group cursor-pointer"
      style={{ animationDelay: `${index * 60}ms` }}
      onClick={() => onClick(session)}
    >
      {/* Timeline dot */}
      <div className="flex flex-col items-center gap-1 w-4 shrink-0">
        <div className={`w-2.5 h-2.5 rounded-full ${dotColor} ring-2 ring-${dotColor.replace('bg-', '')}/20`} />
        <div className="w-px h-4 bg-border" />
      </div>

      {/* Session info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-text-primary truncate">{session.key}</span>
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-elevated text-text-dim shrink-0">{session.kind}</span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-text-dim">
          <span>{session.model}</span>
          <span>|</span>
          <span className="tabular-nums">{(session.totalTokens || 0).toLocaleString()} tokens</span>
          {age !== null && (
            <>
              <span>|</span>
              <Clock size={9} />
              <span className="tabular-nums">{formatAge(age)}</span>
            </>
          )}
        </div>
      </div>

      {/* Context bar mini */}
      <div className="w-24 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] text-text-dim tabular-nums">{pct}%</span>
        </div>
        <div className="progress-bar">
          <div className={`progress-bar-fill ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Flags + transcript icon */}
      <div className="flex gap-1 shrink-0 items-center">
        {(session.flags || []).slice(0, 2).map((f) => (
          <span key={f} className="text-[8px] px-1 py-0.5 rounded bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
            {f}
          </span>
        ))}
        <MessageSquare size={11} className="text-text-dim group-hover:text-neon-cyan transition-colors ml-1" />
      </div>
    </div>
  );
}

function formatAge(secs) {
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m`;
  return `${Math.floor(secs / 3600)}h${Math.floor((secs % 3600) / 60)}m`;
}

export default function SessionTimeline({ status }) {
  // Collect sessions from all agents to avoid duplicates
  const byAgent = status?.sessions?.byAgent || [];
  const seen = new Set();
  const sessions = [];
  for (const group of byAgent) {
    for (const s of (group.recent || [])) {
      const key = `${s.agentId || group.agentId}-${s.key || s.sessionId}`;
      if (!seen.has(key)) {
        seen.add(key);
        sessions.push({ ...s, agentId: s.agentId || group.agentId });
      }
    }
  }
  // Fallback to flat list if byAgent is empty
  if (sessions.length === 0) {
    for (const s of (status?.sessions?.recent || [])) {
      sessions.push(s);
    }
  }
  const [selectedSession, setSelectedSession] = useState(null);

  return (
    <>
      <div className="card p-4 animate-slide-up">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-neon-cyan" />
            <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Sessions</h3>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
              {sessions.length}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-text-dim">
            <Layers size={10} />
            <span>Total: {status?.sessions?.count || 0}</span>
          </div>
        </div>
        <div className="space-y-0.5 max-h-64 overflow-y-auto">
          {sessions.map((s, i) => (
            <SessionRow
              key={`${s.agentId || ''}-${s.key || s.sessionId || i}`}
              session={s}
              index={i}
              onClick={setSelectedSession}
            />
          ))}
          {sessions.length === 0 && (
            <div className="text-center py-6">
              <Activity size={20} className="text-text-dim mx-auto mb-2" />
              <p className="text-xs text-text-dim">No active sessions</p>
            </div>
          )}
        </div>
      </div>

      {selectedSession && (
        <TranscriptViewer
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
        />
      )}
    </>
  );
}
