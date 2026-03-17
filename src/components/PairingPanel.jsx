import { Link2, CheckCircle2, RefreshCw, KeyRound } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { fetchPairingRequests, approvePairing } from '../lib/api';

function PairingRow({ request, onApprove, busy }) {
  const [code, setCode] = useState('');
  const [expanded, setExpanded] = useState(false);

  const channel = request.channel || request.channelId || '?';
  const userId = request.userId || request.lineUserId || request.from || '';
  const displayName = request.displayName || request.userName || userId;

  return (
    <div className="rounded-lg bg-elevated/30 border border-border hover:border-neon-cyan/20 transition-all overflow-hidden">
      <div
        className="flex items-center gap-3 px-3 py-2.5 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="w-8 h-8 rounded-lg bg-neon-amber/10 border border-neon-amber/20 flex items-center justify-center shrink-0">
          <Link2 size={14} className="text-neon-amber" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-semibold text-text-primary truncate">{displayName || 'Unknown'}</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-neon-amber/10 text-neon-amber border border-neon-amber/20 shrink-0">{channel}</span>
          </div>
          {userId && (
            <p className="text-[10px] text-text-dim truncate">{userId}</p>
          )}
        </div>
        <span className="text-[10px] text-neon-amber shrink-0">● Pending</span>
      </div>

      {expanded && (
        <div className="px-3 pb-3 border-t border-border pt-2.5 space-y-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <KeyRound size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-dim" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter pairing code..."
                className="w-full pl-7 pr-3 py-1.5 rounded text-[11px] bg-deep border border-border text-text-primary placeholder-text-dim focus:outline-none focus:border-neon-cyan/50 transition-colors"
              />
            </div>
            <button
              onClick={() => {
                if (code.trim()) onApprove(channel, code.trim());
              }}
              disabled={busy || !code.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] bg-neon-green/10 border border-neon-green/20 text-neon-green hover:bg-neon-green/20 transition-colors disabled:opacity-50 shrink-0"
            >
              <CheckCircle2 size={11} />
              <span>Approve</span>
            </button>
          </div>
          {request.requestedAt && (
            <p className="text-[10px] text-text-dim">
              Requested: {new Date(request.requestedAt).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function PairingPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPairingRequests();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [load]);

  const handleApprove = async (channel, code) => {
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await approvePairing(channel, code);
      setSuccessMsg('Pairing approved successfully');
      setTimeout(() => setSuccessMsg(null), 3000);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const requests = data?.requests || data?.pending || (Array.isArray(data) ? data : []);

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Link2 size={14} className="text-neon-amber" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Pairing</h3>
          {requests.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-amber/10 text-neon-amber border border-neon-amber/20 animate-pulse-soft">
              {requests.length}
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="text-text-dim hover:text-neon-amber transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-neon-red/5 border border-neon-red/20">
          <p className="text-[10px] text-neon-red">{error}</p>
        </div>
      )}
      {successMsg && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-neon-green/5 border border-neon-green/20">
          <p className="text-[10px] text-neon-green">{successMsg}</p>
        </div>
      )}

      <div className="space-y-2">
        {requests.map((req, i) => (
          <PairingRow
            key={req.requestId || req.id || i}
            request={req}
            onApprove={handleApprove}
            busy={busy}
          />
        ))}
        {requests.length === 0 && !loading && (
          <div className="text-center py-5">
            <Link2 size={20} className="text-text-dim mx-auto mb-2" />
            <p className="text-xs text-text-dim">No pending pairing requests</p>
          </div>
        )}
        {loading && requests.length === 0 && (
          <div className="text-center py-5">
            <RefreshCw size={20} className="text-text-dim mx-auto mb-2 animate-spin" />
            <p className="text-xs text-text-dim">Loading requests...</p>
          </div>
        )}
      </div>
    </div>
  );
}
