import { Cpu, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { fetchModels } from '../lib/api';

function formatContext(n) {
  if (!n) return null;
  if (n >= 1000000) return (n / 1000000).toFixed(0) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(0) + 'K';
  return String(n);
}

function ModelRow({ model }) {
  const name = model.name || model.id || model.modelId || 'Unknown';
  const contextSize = model.contextWindow || model.context || model.maxTokens || null;
  const available = model.available !== false && model.status !== 'unavailable' && model.status !== 'disabled';
  const tags = model.tags || model.capabilities || [];
  // Compute bar width as a log-scaled fraction of 2M tokens max
  const maxCtx = 2000000;
  const ctxPct = contextSize ? Math.min(100, Math.round((Math.log(contextSize) / Math.log(maxCtx)) * 100)) : 0;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-elevated/50 transition-colors group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {available ? (
            <CheckCircle2 size={10} className="text-neon-green shrink-0" />
          ) : (
            <XCircle size={10} className="text-neon-red shrink-0" />
          )}
          <span className="text-xs font-semibold text-text-primary truncate">{name}</span>
        </div>

        {contextSize && (
          <div className="mb-1">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] text-text-dim">Context</span>
              <span className="text-[10px] font-mono text-neon-purple">{formatContext(contextSize)}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill bg-neon-purple" style={{ width: `${ctxPct}%` }} />
            </div>
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {tags.slice(0, 4).map((tag, i) => (
              <span
                key={i}
                className="text-[9px] px-1.5 py-0.5 rounded-full bg-elevated border border-border text-text-dim"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0">
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${
          available
            ? 'bg-neon-green/10 text-neon-green border-neon-green/20'
            : 'bg-neon-red/10 text-neon-red border-neon-red/20'
        }`}>
          {available ? 'available' : 'unavailable'}
        </span>
      </div>
    </div>
  );
}

export default function ModelPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchModels();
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

  const models = data?.models || (Array.isArray(data) ? data : []);
  const available = models.filter((m) => m.available !== false && m.status !== 'unavailable' && m.status !== 'disabled');
  const unavailable = models.filter((m) => m.available === false || m.status === 'unavailable' || m.status === 'disabled');

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Cpu size={14} className="text-neon-cyan" />
          <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Models</h3>
          {models.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
              {available.length}/{models.length}
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="text-text-dim hover:text-neon-cyan transition-colors disabled:opacity-50"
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
        {available.map((model, i) => (
          <ModelRow key={model.id || model.name || model.modelId || i} model={model} />
        ))}
        {unavailable.length > 0 && available.length > 0 && (
          <div className="border-t border-border my-2" />
        )}
        {unavailable.map((model, i) => (
          <ModelRow key={model.id || model.name || model.modelId || i} model={model} />
        ))}
        {models.length === 0 && !loading && (
          <div className="text-center py-5">
            <Cpu size={20} className="text-text-dim mx-auto mb-2" />
            <p className="text-xs text-text-dim">No models found</p>
          </div>
        )}
        {loading && models.length === 0 && (
          <div className="text-center py-5">
            <RefreshCw size={20} className="text-text-dim mx-auto mb-2 animate-spin" />
            <p className="text-xs text-text-dim">Loading models...</p>
          </div>
        )}
      </div>
    </div>
  );
}
