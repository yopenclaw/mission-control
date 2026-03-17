import { DollarSign, TrendingUp } from 'lucide-react';

// Pricing per million tokens (USD)
const MODEL_PRICING = {
  // Claude models
  'claude-opus-4':    { input: 15,   output: 75,   cache: 1.875 },
  'claude-opus-4-5':  { input: 15,   output: 75,   cache: 1.875 },
  'claude-opus-3':    { input: 15,   output: 75,   cache: 1.875 },
  'claude-sonnet-4':  { input: 3,    output: 15,   cache: 0.375 },
  'claude-sonnet-4-5':{ input: 3,    output: 15,   cache: 0.375 },
  'claude-sonnet-3-5':{ input: 3,    output: 15,   cache: 0.375 },
  'claude-haiku-3-5': { input: 0.8,  output: 4,    cache: 0.1   },
  'claude-haiku-3':   { input: 0.25, output: 1.25, cache: 0.03  },
  // GPT models
  'gpt-4o':           { input: 2.5,  output: 10,   cache: 1.25  },
  'gpt-4o-mini':      { input: 0.15, output: 0.6,  cache: 0.075 },
  'gpt-4-turbo':      { input: 10,   output: 30,   cache: 1.25  },
  'gpt-4':            { input: 30,   output: 60,   cache: 3.75  },
  'gpt-5':            { input: 5,    output: 20,   cache: 2.5   },
  'gpt-5.4':          { input: 5,    output: 20,   cache: 2.5   },
  'o1':               { input: 15,   output: 60,   cache: 7.5   },
  'o3':               { input: 10,   output: 40,   cache: 2.5   },
};

const DEFAULT_PRICING = { input: 3, output: 15, cache: 0.375 };

function getPricing(model) {
  if (!model) return DEFAULT_PRICING;
  const lower = model.toLowerCase();
  for (const [key, pricing] of Object.entries(MODEL_PRICING)) {
    if (lower.includes(key)) return pricing;
  }
  return DEFAULT_PRICING;
}

function calcCost(session) {
  const pricing = getPricing(session.model);
  const input = (session.inputTokens || 0) / 1_000_000;
  const output = (session.outputTokens || 0) / 1_000_000;
  const cache = (session.cacheRead || 0) / 1_000_000;
  return input * pricing.input + output * pricing.output + cache * pricing.cache;
}

function formatCost(usd) {
  if (usd >= 1) return '$' + usd.toFixed(3);
  if (usd >= 0.001) return '$' + usd.toFixed(4);
  return '$' + usd.toFixed(6);
}

function CostRow({ session }) {
  const cost = calcCost(session);
  const pricing = getPricing(session.model);
  const pct = cost > 0 ? Math.min(100, (cost / 0.1) * 100) : 0; // scale 0–$0.10

  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-medium text-text-primary truncate">{session.key}</span>
          <span className="text-[9px] text-neon-purple shrink-0">{session.model?.slice(0, 16)}</span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-bar-fill bg-gradient-to-r from-neon-amber to-neon-red"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="text-xs font-semibold text-neon-amber tabular-nums shrink-0">{formatCost(cost)}</span>
    </div>
  );
}

export default function CostTracker({ status }) {
  const sessions = status?.sessions?.recent || [];

  const totalCost = sessions.reduce((sum, s) => sum + calcCost(s), 0);

  const modelBreakdown = {};
  for (const s of sessions) {
    const model = s.model || 'unknown';
    const cost = calcCost(s);
    modelBreakdown[model] = (modelBreakdown[model] || 0) + cost;
  }
  const topModels = Object.entries(modelBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  return (
    <div className="card p-4 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <DollarSign size={14} className="text-neon-amber" />
        <h3 className="text-xs font-semibold tracking-widest text-text-secondary uppercase">Cost Tracking</h3>
      </div>

      {/* Total cost spotlight */}
      <div className="flex items-center justify-between mb-4 p-3 rounded-xl bg-neon-amber/5 border border-neon-amber/15">
        <div>
          <p className="text-[10px] text-text-dim mb-1">Session Total</p>
          <p className="text-2xl font-bold text-neon-amber glow-amber tabular-nums">
            {formatCost(totalCost)}
          </p>
        </div>
        <div className="text-right">
          <TrendingUp size={20} className="text-neon-amber/40 ml-auto mb-1" />
          <p className="text-[10px] text-text-dim">{sessions.length} sessions</p>
        </div>
      </div>

      {/* Per-model breakdown */}
      {topModels.length > 0 && (
        <div className="mb-3">
          <p className="text-[10px] text-text-dim tracking-wider mb-2">BY MODEL</p>
          <div className="space-y-1.5">
            {topModels.map(([model, cost]) => (
              <div key={model} className="flex items-center justify-between">
                <span className="text-[10px] text-text-secondary truncate max-w-[60%]">{model}</span>
                <span className="text-[10px] text-neon-amber tabular-nums font-medium">{formatCost(cost)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Per-session cost */}
      {sessions.length > 0 && (
        <>
          <div className="border-t border-border pt-3">
            <p className="text-[10px] text-text-dim tracking-wider mb-2">PER SESSION</p>
            <div className="space-y-0.5 max-h-40 overflow-y-auto">
              {sessions.map((s) => (
                <CostRow key={s.sessionId || s.key} session={s} />
              ))}
            </div>
          </div>
        </>
      )}

      {sessions.length === 0 && (
        <div className="text-center py-4">
          <DollarSign size={20} className="text-text-dim mx-auto mb-2" />
          <p className="text-xs text-text-dim">No sessions to calculate cost</p>
        </div>
      )}

      {/* Pricing reference */}
      <div className="mt-3 pt-3 border-t border-border">
        <p className="text-[9px] text-text-dim tracking-wider mb-1.5">PRICING REFERENCE (per 1M tokens)</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
          {[
            ['claude-opus-4', '$15 / $75'],
            ['claude-sonnet-4', '$3 / $15'],
            ['gpt-4o', '$2.5 / $10'],
            ['gpt-5', '$5 / $20'],
          ].map(([model, price]) => (
            <div key={model} className="flex items-center justify-between">
              <span className="text-[9px] text-text-dim truncate">{model}</span>
              <span className="text-[9px] text-text-dim tabular-nums">{price}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
