import { X, MessageSquare, User, Bot, Settings, Loader2, ChevronDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { fetchSessionPreview } from '../lib/api';

function formatNum(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

function MessageBubble({ message }) {
  const role = message.role || 'unknown';
  const content = message.content || message.text || '';

  const isUser = role === 'user';
  const isAssistant = role === 'assistant';
  const isSystem = role === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-elevated border border-border">
          <Settings size={10} className="text-text-dim" />
          <span className="text-[10px] text-text-dim line-clamp-2 max-w-xs">{content}</span>
        </div>
      </div>
    );
  }

  const inputTok = message.inputTokens || message.usage?.input_tokens || 0;
  const outputTok = message.outputTokens || message.usage?.output_tokens || 0;

  // Handle array content (e.g. tool_use blocks)
  let displayContent = content;
  if (Array.isArray(content)) {
    displayContent = content
      .map((block) => {
        if (typeof block === 'string') return block;
        if (block.type === 'text') return block.text;
        if (block.type === 'tool_use') return `[Tool: ${block.name}]`;
        if (block.type === 'tool_result') return `[Tool Result]`;
        return JSON.stringify(block);
      })
      .join('\n');
  }

  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
        isUser
          ? 'bg-neon-blue/20 border border-neon-blue/30'
          : 'bg-neon-purple/20 border border-neon-purple/30'
      }`}>
        {isUser
          ? <User size={12} className="text-neon-blue" />
          : <Bot size={12} className="text-neon-purple" />
        }
      </div>

      {/* Bubble */}
      <div className={`max-w-[75%] rounded-xl px-3 py-2 ${
        isUser
          ? 'bg-neon-blue/10 border border-neon-blue/20 rounded-tr-sm'
          : 'bg-elevated border border-border rounded-tl-sm'
      }`}>
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-[10px] font-semibold ${isUser ? 'text-neon-blue' : 'text-neon-purple'}`}>
            {isUser ? 'User' : 'Assistant'}
          </span>
          {(inputTok > 0 || outputTok > 0) && (
            <span className="text-[9px] text-text-dim">
              {inputTok > 0 && `↑${formatNum(inputTok)}`}
              {outputTok > 0 && ` ↓${formatNum(outputTok)}`}
            </span>
          )}
        </div>
        <p className="text-[11px] text-text-secondary whitespace-pre-wrap leading-relaxed break-words">
          {displayContent || <span className="text-text-dim italic">[empty]</span>}
        </p>
      </div>
    </div>
  );
}

export default function TranscriptViewer({ session, onClose }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [limit, setLimit] = useState(20);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!session?.key) return;
    setLoading(true);
    setError(null);
    fetchSessionPreview(session.key, limit)
      .then((data) => {
        const msgs = data?.messages || data?.transcript || (Array.isArray(data) ? data : []);
        setMessages(msgs);
        setTimeout(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          }
        }, 50);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [session?.key, limit]);

  if (!session) return null;

  const pct = session.percentUsed || 0;
  const barColor = pct > 80 ? 'bg-neon-red' : pct > 50 ? 'bg-neon-amber' : 'bg-neon-cyan';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-void/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col card rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/20 flex items-center justify-center">
              <MessageSquare size={16} className="text-neon-cyan" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">{session.key}</h2>
              <div className="flex items-center gap-2 text-[10px] text-text-dim mt-0.5">
                <span>{session.model}</span>
                <span>·</span>
                <span>{formatNum(session.totalTokens || 0)} tokens</span>
                <span>·</span>
                <span className={pct > 80 ? 'text-neon-red' : pct > 50 ? 'text-neon-amber' : 'text-neon-cyan'}>{pct}% used</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-elevated hover:bg-elevated/80 border border-border flex items-center justify-center text-text-dim hover:text-text-primary transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Context bar */}
        <div className="px-4 py-2 border-b border-border shrink-0">
          <div className="progress-bar">
            <div className={`progress-bar-fill ${barColor}`} style={{ width: `${pct}%` }} />
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={20} className="text-neon-cyan animate-spin mr-2" />
              <span className="text-xs text-text-dim">Loading transcript...</span>
            </div>
          )}
          {error && (
            <div className="text-center py-6">
              <p className="text-xs text-neon-red mb-1">Failed to load transcript</p>
              <p className="text-[10px] text-text-dim">{error}</p>
            </div>
          )}
          {!loading && !error && messages.length === 0 && (
            <div className="text-center py-8">
              <MessageSquare size={24} className="text-text-dim mx-auto mb-2" />
              <p className="text-xs text-text-dim">No messages in transcript</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} />
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border shrink-0 flex items-center justify-between">
          <span className="text-[10px] text-text-dim">{messages.length} messages shown</span>
          {messages.length >= limit && (
            <button
              onClick={() => setLimit((l) => l + 20)}
              className="flex items-center gap-1 text-[10px] text-neon-cyan hover:text-neon-cyan/80 transition-colors"
            >
              <ChevronDown size={10} />
              <span>Load more</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
