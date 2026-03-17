import { useGateway } from './hooks/useGateway';
import TopBar from './components/TopBar';
import MetricCards from './components/MetricCards';
import SystemStatus from './components/SystemStatus';
import AgentPanel from './components/AgentPanel';
import ChannelPanel from './components/ChannelPanel';
import ChannelUsagePanel from './components/ChannelUsagePanel';
import SessionTimeline from './components/SessionTimeline';
import TokenChart from './components/TokenChart';
import HeartbeatMonitor from './components/HeartbeatMonitor';
import EventLog from './components/EventLog';
import HexGrid from './components/HexGrid';
import DevicePanel from './components/DevicePanel';
import PairingPanel from './components/PairingPanel';
import CostTracker from './components/CostTracker';
import CronPanel from './components/CronPanel';
import ModelPanel from './components/ModelPanel';
import { setToken, getDataSources } from './lib/api';
import { LobsterAvatar, PALETTES } from './components/Avatar';
import AgentGridView from './components/AgentGridView';
import { useEffect, useState } from 'react';

function LoadingScreen() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-void relative">
      <HexGrid />
      <div className="relative z-10 text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/30 flex items-center justify-center" style={{ animation: 'float 3s ease-in-out infinite' }}>
          <LobsterAvatar color={PALETTES.cyan} size={64} />
        </div>
        <h1 className="text-lg font-semibold text-text-primary glow-cyan mb-2">MISSION CONTROL</h1>
        <p className="text-xs text-text-dim animate-pulse-soft">Connecting to Gateway...</p>
        <div className="mt-6 w-48 mx-auto progress-bar">
          <div className="progress-bar-fill bg-gradient-to-r from-neon-cyan to-neon-purple animate-gradient" style={{ width: '60%' }} />
        </div>
      </div>
    </div>
  );
}

function ErrorScreen({ error, onRetry }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-void relative">
      <HexGrid />
      <div className="relative z-10 text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-neon-red/10 border border-neon-red/30 flex items-center justify-center">
          <span className="text-2xl">!</span>
        </div>
        <h1 className="text-lg font-semibold text-neon-red glow-red mb-2">CONNECTION FAILED</h1>
        <p className="text-xs text-text-dim mb-4 max-w-xs">{error}</p>
        <p className="text-[10px] text-text-dim mb-4">
          Make sure the gateway is running on <span className="text-neon-cyan">127.0.0.1:18789</span>
        </p>
        <button
          onClick={onRetry}
          className="px-4 py-2 rounded-lg bg-neon-red/10 border border-neon-red/30 text-neon-red text-xs hover:bg-neon-red/20 transition-colors"
        >
          Retry Connection
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { health, status, presence, loading, error, lastUpdate, refresh } = useGateway(5000);
  const [view, setView] = useState('dashboard');

  // Extract token from URL hash on mount
  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/token=([^&]+)/);
    if (match) {
      setToken(match[1]);
    }
  }, []);

  if (loading && !health) {
    return <LoadingScreen />;
  }

  if (error && !health) {
    return <ErrorScreen error={error} onRetry={refresh} />;
  }

  return (
    <div className="w-full h-full flex flex-col bg-void relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 pointer-events-none">
        <HexGrid />
      </div>

      {/* Scanline overlay */}
      <div className="absolute inset-0 scanline pointer-events-none z-40" />

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full">
        <TopBar health={health} status={status} lastUpdate={lastUpdate} onRefresh={refresh} />

        {/* View toggle tab bar */}
        <div className="flex items-center gap-1 px-5 py-2 border-b border-border bg-abyss/60 shrink-0">
          <button
            onClick={() => setView('dashboard')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${view === 'dashboard' ? 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20' : 'text-text-dim hover:text-text-secondary'}`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setView('agents')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${view === 'agents' ? 'bg-neon-purple/10 text-neon-purple border border-neon-purple/20' : 'text-text-dim hover:text-text-secondary'}`}
          >
            Agents
          </button>
        </div>

        {view === 'dashboard' ? (
          <main className="flex-1 overflow-y-auto p-4 grid-bg">
            <div className="max-w-[1600px] mx-auto space-y-4">
              {/* Row 1: Metric Cards */}
              <MetricCards health={health} status={status} />

              {/* Row 2: Main Grid */}
              <div className="grid grid-cols-12 gap-4">
                {/* Left Column: System + Channels */}
                <div className="col-span-3 space-y-4">
                  <SystemStatus health={health} presence={presence} />
                  <ChannelPanel health={health} />
                  <ChannelUsagePanel />
                  <DevicePanel />
                  <PairingPanel />
                </div>

                {/* Center Column: Agents + Sessions + Heartbeat + Cron + Models */}
                <div className="col-span-5 space-y-4">
                  <AgentPanel health={health} status={status} />
                  <SessionTimeline status={status} />
                  <HeartbeatMonitor health={health} />
                  <CronPanel />
                  <ModelPanel />
                </div>

                {/* Right Column: Tokens + Cost + Event Log */}
                <div className="col-span-4 space-y-4">
                  <TokenChart status={status} />
                  <CostTracker status={status} />
                  <div className="h-72">
                    <EventLog health={health} status={status} />
                  </div>
                </div>
              </div>
            </div>
          </main>
        ) : (
          <AgentGridView health={health} status={status} />
        )}

        {/* Bottom status bar */}
        <footer className="h-7 flex items-center justify-between px-4 border-t border-border bg-abyss/80 text-[10px] text-text-dim shrink-0">
          <div className="flex items-center gap-3">
            <span>OpenClaw Mission Control</span>
            <span className="text-border">|</span>
            <span>Gateway: <span className="text-neon-cyan">ws://127.0.0.1:18789</span></span>
          </div>
          <div className="flex items-center gap-3">
            <span>Sessions: <span className="text-text-secondary">{status?.sessions?.count || 0}</span></span>
            <span className="text-border">|</span>
            <span>Agents: <span className="text-text-secondary">{health?.agents?.length || 0}</span></span>
            <span className="text-border">|</span>
            <span className={health?.ok ? 'text-neon-green' : 'text-neon-red'}>
              {health?.ok ? '● CONNECTED' : '○ DISCONNECTED'}
            </span>
            {(() => {
              const src = getDataSources();
              const items = Object.entries(src);
              if (items.length === 0) return null;
              return (
                <>
                  <span className="text-border">|</span>
                  {items.map(([k, v]) => (
                    <span key={k} className="flex items-center gap-1">
                      <span className="text-text-dim">{k}:</span>
                      <span className={v === 'cli' ? 'text-neon-green' : 'text-neon-amber'}>{v.toUpperCase()}</span>
                    </span>
                  ))}
                </>
              );
            })()}
          </div>
        </footer>
      </div>
    </div>
  );
}
