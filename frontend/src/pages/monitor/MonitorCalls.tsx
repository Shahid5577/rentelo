import { useState, useEffect } from 'react';
import { api, wsManager } from '../../services/api';
import { Call } from '../../types';
import { PhoneIncoming, PhoneOutgoing, MessageSquare, X, RefreshCw } from 'lucide-react';

function CallTranscriptModal({ call, onClose }: { call: Call; onClose: () => void }) {
  const [recording, setRecording] = useState<{ messages: Array<{ role: string; content: string }>; summary: string } | null>(null);

  useEffect(() => {
    api.getCallRecording(call.call_id).then(r => setRecording(r as typeof recording)).catch(() => {});
  }, [call.call_id]);

  const msgs = recording?.messages || call.messages || [];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-dark-800 flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="font-semibold text-white">{call.customer_name}</h3>
            <p className="text-xs text-dark-500">{call.call_id} · {call.call_type}</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>

        {(call.ai_summary || recording?.summary) && (
          <div className="px-4 py-3 bg-brand-900/20 border-b border-brand-900/30 flex-shrink-0">
            <p className="text-xs text-brand-400 font-medium mb-1">AI Summary</p>
            <p className="text-sm text-dark-200">{call.ai_summary || recording?.summary}</p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {msgs.length === 0 ? (
            <p className="text-center text-dark-500 text-sm py-8">No transcript available</p>
          ) : msgs.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'assistant' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs rounded-2xl px-3.5 py-2.5 text-sm ${
                msg.role === 'assistant'
                  ? 'bg-brand-600/20 border border-brand-600/30 text-brand-100 rounded-br-sm'
                  : 'bg-dark-800 text-dark-200 rounded-bl-sm'
              }`}>
                <p className={`text-xs mb-1 font-medium ${msg.role === 'assistant' ? 'text-brand-400' : 'text-dark-500'}`}>
                  {msg.role === 'assistant' ? 'AI Agent' : 'Customer'}
                </p>
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-dark-800 flex-shrink-0 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xs text-dark-500">Duration</p>
            <p className="text-sm font-medium text-white">{call.duration_seconds ? `${Math.floor(call.duration_seconds / 60)}m ${call.duration_seconds % 60}s` : 'Ongoing'}</p>
          </div>
          <div>
            <p className="text-xs text-dark-500">Sentiment</p>
            <p className={`text-sm font-medium ${call.sentiment_score && call.sentiment_score > 0.6 ? 'text-emerald-400' : call.sentiment_score && call.sentiment_score > 0.4 ? 'text-amber-400' : 'text-red-400'}`}>
              {call.sentiment_score ? `${Math.round(call.sentiment_score * 100)}%` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-500">Result</p>
            <p className="text-sm font-medium text-white capitalize">{call.disposition || call.status}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MonitorCalls() {
  const [callsList, setCallsList] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailCall, setDetailCall] = useState<Call | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    loadData();
    const off = wsManager.on('call_update', () => { loadData(); });
    return () => off();
  }, []);

  const loadData = async () => {
    try {
      const data = await api.getCalls({ recent: '100' });
      setCallsList((data as Call[]).sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()));
    } catch {} finally { setLoading(false); }
  };

  const filtered = callsList.filter(c => {
    if (filter === 'active') return c.status === 'active' || c.status === 'initiated';
    if (filter === 'completed') return c.status === 'completed';
    return true;
  });

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Call Monitor</h1>
          <p className="text-dark-400 text-sm">{filtered.length} calls</p>
        </div>
        <button onClick={loadData} className="btn-secondary flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="flex gap-1 bg-dark-900 border border-dark-800 rounded-lg p-1 w-fit">
        {[['all', 'All'], ['active', 'Active'], ['completed', 'Completed']].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v as typeof filter)}
            className={`px-3 py-1 rounded text-xs transition-colors ${filter === v ? 'bg-brand-600/30 text-brand-300' : 'text-dark-400 hover:text-dark-200'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {loading ? <p className="text-dark-500 text-sm">Loading...</p> :
         filtered.length === 0 ? <p className="text-dark-500 text-sm py-8 text-center">No calls</p> :
         filtered.map(call => (
          <div key={call.call_id} className={`card p-4 flex items-center gap-4 ${call.status === 'active' ? 'border-emerald-800/40 bg-emerald-900/5' : ''}`}>
            {/* Type icon */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${call.call_type === 'inbound' ? 'bg-blue-900/30' : 'bg-brand-900/30'}`}>
              {call.call_type === 'inbound' ? <PhoneIncoming className="w-5 h-5 text-blue-400" /> : <PhoneOutgoing className="w-5 h-5 text-brand-400" />}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="font-medium text-white">{call.customer_name}</span>
                {call.status === 'active' && (
                  <span className="badge badge-green text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
                  </span>
                )}
                <span className={`badge text-xs ${call.disposition === 'resolved' ? 'badge-green' : call.disposition === 'escalated' ? 'badge-red' : 'badge-gray'}`}>
                  {call.disposition || call.status}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-dark-500">
                <span className="font-mono">{call.call_id}</span>
                {call.booking_id && <span>{call.booking_id}</span>}
                <span>{new Date(call.started_at).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {call.ai_summary && (
                <p className="text-xs text-dark-400 mt-1 truncate">{call.ai_summary}</p>
              )}
            </div>

            {/* Sentiment */}
            {call.sentiment_score != null && (
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className="text-xs text-dark-500">Sentiment</div>
                <div className="w-16 bg-dark-800 rounded-full h-1.5">
                  <div className={`h-1.5 rounded-full ${call.sentiment_score > 0.6 ? 'bg-emerald-500' : call.sentiment_score > 0.4 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${call.sentiment_score * 100}%` }} />
                </div>
                <div className="text-xs text-dark-400">{Math.round(call.sentiment_score * 100)}%</div>
              </div>
            )}

            <button onClick={() => setDetailCall(call)} className="btn-ghost p-2 text-blue-400">
              <MessageSquare className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {detailCall && <CallTranscriptModal call={detailCall} onClose={() => setDetailCall(null)} />}
    </div>
  );
}
