import { Clock, Play, Trash2, RefreshCw, Calendar } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { fetchCronJobs, runCronJob, removeCronJob } from '../lib/api';

function formatNextRun(ts) {
  if (!ts) return '—';
  try {
    const d = new Date(ts);
    const now = new Date();
    const diff = d - now;
    if (diff < 0) return 'Overdue';
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${mins % 60}m`;
    return d.toLocaleDateString();
  } catch {
    return String(ts).slice(0, 16);
  }
}

function CronRow({ job, onRun, onDelete, busy }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const jobId = job.id || job.jobId || job.name;
  const name = job.name || job.id || 'Unnamed Job';
  const rawSchedule = job.schedule || job.cron || '?';
  const schedule = typeof rawSchedule === 'object' ? (rawSchedule.expr || rawSchedule.kind || JSON.stringify(rawSchedule)) : String(rawSchedule);
  const rawChannel = job.channel || job.channelId || '';
  const channel = typeof rawChannel === 'object' ? (rawChannel.id || rawChannel.name || '') : String(rawChannel);
  const isActive = job.enabled !== false && job.active !== false;
  const rawNext = job.nextRun || job.next || job.nextRunAtMs || null;
  const nextRun = typeof rawNext === 'object' ? rawNext?.ts || rawNext?.time || null : rawNext;
  const rawLast = job.lastRun || job.last || job.lastRunAtMs || null;
  const lastRun = typeof rawLast === 'object' ? rawLast?.ts || rawLast?.time || null : rawLast;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-elevated/50 transition-colors group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-semibold text-text-primary truncate">{name}</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 ${
            isActive
              ? 'bg-neon-green/10 text-neon-green border-neon-green/20'
              : 'bg-elevated text-text-dim border-border'
          }`}>
            {isActive ? 'active' : 'inactive'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-text-dim">
          <span className="font-mono text-neon-cyan/70">{schedule}</span>
          {channel && <><span>·</span><span>{channel}</span></>}
          {nextRun && <><span>·</span><span className="text-neon-amber">next: {formatNextRun(nextRun)}</span></>}
        </div>
        {lastRun && (
          <p className="text-[9px] text-text-dim mt-0.5">
            Last run: {formatNextRun(lastRun)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => onRun(jobId)}
          disabled={busy}
          title="Run now"
          className="w-6 h-6 rounded flex items-center justify-center bg-neon-green/10 border border-neon-green/20 text-neon-green hover:bg-neon-green/20 transition-colors disabled:opacity-50"
        >
          <Play size={10} />
        </button>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            disabled={busy}
            title="Delete"
            className="w-6 h-6 rounded flex items-center justify-center bg-neon-red/10 border border-neon-red/20 text-neon-red hover:bg-neon-red/20 transition-colors disabled:opacity-50"
          >
            <Trash2 size={10} />
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              onClick={() => { onDelete(jobId); setConfirmDelete(false); }}
              disabled={busy}
              className="px-2 py-1 rounded text-[10px] bg-neon-red/20 border border-neon-red/40 text-neon-red hover:bg-neon-red/30 transition-colors disabled:opacity-50"
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="text-[10px] text-text-dim hover:text-text-secondary transition-colors px-1"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CronPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchCronJobs();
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

  const handleRun = async (jobId) => {
    setBusy(true);
    setError(null);
    try {
      await runCronJob(jobId);
      setSuccessMsg(`Job "${jobId}" triggered`);
      setTimeout(() => setSuccessMsg(null), 3000);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (jobId) => {
    setBusy(true);
    setError(null);
    try {
      await removeCronJob(jobId);
      setSuccessMsg(`Job "${jobId}" deleted`);
      setTimeout(() => setSuccessMsg(null), 3000);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const jobs = data?.jobs || data?.crons || (Array.isArray(data) ? data : []);

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-neon-purple" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Cron Jobs</h3>
          {jobs.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
              {jobs.length}
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="text-text-dim hover:text-neon-purple transition-colors disabled:opacity-50"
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

      <div className="space-y-0.5">
        {jobs.map((job, i) => (
          <CronRow
            key={job.id || job.jobId || job.name || i}
            job={job}
            onRun={handleRun}
            onDelete={handleDelete}
            busy={busy}
          />
        ))}
        {jobs.length === 0 && !loading && (
          <div className="text-center py-5">
            <Clock size={20} className="text-text-dim mx-auto mb-2" />
            <p className="text-xs text-text-dim">No cron jobs configured</p>
          </div>
        )}
        {loading && jobs.length === 0 && (
          <div className="text-center py-5">
            <RefreshCw size={20} className="text-text-dim mx-auto mb-2 animate-spin" />
            <p className="text-xs text-text-dim">Loading jobs...</p>
          </div>
        )}
      </div>
    </div>
  );
}
