import { Terminal, ChevronDown, RefreshCw } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchLogs } from '../lib/api';

const LEVEL_STYLES = {
  error:   { color: 'text-neon-red',    prefix: 'ERR' },
  warn:    { color: 'text-neon-amber',  prefix: 'WRN' },
  warning: { color: 'text-neon-amber',  prefix: 'WRN' },
  info:    { color: 'text-neon-cyan',   prefix: 'INF' },
  debug:   { color: 'text-text-dim',    prefix: 'DBG' },
  system:  { color: 'text-neon-cyan',   prefix: 'SYS' },
  agent:   { color: 'text-neon-purple', prefix: 'AGT' },
  channel: { color: 'text-neon-green',  prefix: 'CHN' },
};

function getStyle(entry) {
  const lvl = (entry.level || entry.type || 'info').toLowerCase();
  return LEVEL_STYLES[lvl] || LEVEL_STYLES.info;
}

function formatTs(entry) {
  const raw = entry.ts || entry.time || entry.timestamp;
  if (!raw) return '--:--:--';
  try {
    return new Date(raw).toLocaleTimeString('en-US', { hour12: false });
  } catch {
    return String(raw).slice(0, 8);
  }
}

function getMessage(entry) {
  return entry.msg || entry.message || entry.raw || JSON.stringify(entry);
}

export default function EventLog({ health, status }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const entries = await fetchLogs();
      if (Array.isArray(entries) && entries.length > 0) {
        const mapped = entries.map((e, i) => ({
          id: `log-${i}-${e.ts || e.time || i}`,
          ts: formatTs(e),
          style: getStyle(e),
          message: getMessage(e),
        }));
        setLogs(mapped);
      }
    } catch {
      // fall through — keep existing logs
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + refresh every 10s
  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    setAutoScroll(scrollHeight - scrollTop - clientHeight < 40);
  };

  return (
    <div className="card p-4 animate-slide-up flex flex-col" style={{ height: '100%' }}>
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-neon-cyan" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Gateway Log</h3>
          {loading && (
            <RefreshCw size={10} className="text-neon-cyan animate-spin" />
          )}
        </div>
        <div className="flex items-center gap-2">
          {!autoScroll && (
            <button
              onClick={() => setAutoScroll(true)}
              className="flex items-center gap-1 text-[10px] text-neon-cyan hover:text-neon-cyan/80 transition-colors"
            >
              <ChevronDown size={10} />
              <span>Auto-scroll</span>
            </button>
          )}
          <button
            onClick={load}
            className="text-[10px] text-text-dim hover:text-neon-cyan transition-colors"
          >
            <RefreshCw size={10} />
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto space-y-0.5 font-mono text-[10px]"
      >
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-2 py-0.5 animate-slide-up">
            <span className="text-text-dim tabular-nums shrink-0">{log.ts}</span>
            <span className={`${log.style.color} font-semibold shrink-0 w-5`}>{log.style.prefix}</span>
            <span className="text-text-secondary break-all">{log.message}</span>
          </div>
        ))}
        {logs.length === 0 && !loading && (
          <div className="text-text-dim text-center py-4 text-[10px]">
            No log entries found
          </div>
        )}
        {logs.length === 0 && loading && (
          <div className="text-text-dim text-center py-4 text-[10px]">
            Loading logs...
          </div>
        )}
      </div>
    </div>
  );
}
