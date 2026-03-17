import { Smartphone, CheckCircle2, XCircle, RefreshCw, Shield } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { fetchDevices, approveDevice, rejectDevice } from '../lib/api';

function DeviceRow({ device, onApprove, onReject, busy }) {
  const isPending = device.status === 'pending';
  const isApproved = !isPending;

  const statusColor = isApproved ? 'text-neon-green' : 'text-neon-amber';
  const statusDot = isApproved ? 'bg-neon-green' : 'bg-neon-amber';

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-elevated/50 transition-colors group">
      <div className="relative shrink-0">
        <div className="w-8 h-8 rounded-lg bg-neon-blue/10 border border-neon-blue/20 flex items-center justify-center">
          <Smartphone size={14} className="text-neon-blue" />
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-deep ${statusDot}`} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-semibold text-text-primary truncate">
            {device.displayName || device.name || device.deviceId || device.id || 'Unknown Device'}
          </span>
          {device.role && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-elevated text-text-dim shrink-0">{device.role}</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-text-dim">
          <span className={statusColor}>{isPending ? 'pending' : 'paired'}</span>
          {device.platform && <><span>·</span><span>{device.platform}</span></>}
          {(device.scopes || []).length > 0 && (
            <><span>·</span><span>{device.scopes.length} scopes</span></>
          )}
        </div>
      </div>

      {isPending && (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onApprove(device.requestId || device.id)}
            disabled={busy}
            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] bg-neon-green/10 border border-neon-green/20 text-neon-green hover:bg-neon-green/20 transition-colors disabled:opacity-50"
          >
            <CheckCircle2 size={10} />
            <span>Approve</span>
          </button>
          <button
            onClick={() => onReject(device.requestId || device.id)}
            disabled={busy}
            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] bg-neon-red/10 border border-neon-red/20 text-neon-red hover:bg-neon-red/20 transition-colors disabled:opacity-50"
          >
            <XCircle size={10} />
            <span>Reject</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function DevicePanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDevices();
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

  const handleApprove = async (requestId) => {
    setBusy(true);
    try {
      await approveDevice(requestId);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (requestId) => {
    setBusy(true);
    try {
      await rejectDevice(requestId);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const allDevices = [
    ...(data?.pending || []).map((d) => ({ ...d, status: 'pending' })),
    ...(data?.devices || data?.paired || data?.approved || []),
  ];

  const pendingCount = (data?.pending || []).length;

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-neon-blue" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Devices</h3>
          {pendingCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-amber/10 text-neon-amber border border-neon-amber/20 animate-pulse-soft">
              {pendingCount} pending
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="text-text-dim hover:text-neon-blue transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-neon-red/5 border border-neon-red/20">
          <p className="text-[10px] text-neon-red">{error}</p>
        </div>
      )}

      <div className="space-y-0.5">
        {allDevices.map((device, i) => (
          <DeviceRow
            key={device.requestId || device.id || device.deviceId || i}
            device={device}
            onApprove={handleApprove}
            onReject={handleReject}
            busy={busy}
          />
        ))}
        {allDevices.length === 0 && !loading && (
          <div className="text-center py-5">
            <Smartphone size={20} className="text-text-dim mx-auto mb-2" />
            <p className="text-xs text-text-dim">No devices found</p>
          </div>
        )}
        {loading && allDevices.length === 0 && (
          <div className="text-center py-5">
            <RefreshCw size={20} className="text-text-dim mx-auto mb-2 animate-spin" />
            <p className="text-xs text-text-dim">Loading devices...</p>
          </div>
        )}
      </div>
    </div>
  );
}
