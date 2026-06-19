import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Call } from '../../types';
import { Search, Download, PhoneIncoming, PhoneOutgoing, X, MessageSquare, Clock } from 'lucide-react';

function CallDetailModal({ call, onClose }: { call: Call; onClose: () => void }) {
  const [recording, setRecording] = useState<{ messages: object[]; summary: string } | null>(null);

  useEffect(() => {
    api.getCallRecording(call.call_id).then(r => setRecording(r as typeof recording)).catch(() => {});
  }, [call.call_id]);

  const sentimentColor = (score?: number) => {
    if (!score) return 'text-dark-400';
    if (score > 0.6) return 'text-emerald-400';
    if (score > 0.4) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-dark-800 flex items-center justify-between sticky top-0 bg-dark-900">
          <div>
            <h3 className="font-semibold text-white">Call — {call.call_id}</h3>
            <p className="text-xs text-dark-500">{call.customer_name} · {new Date(call.started_at).toLocaleString('en-IN')}</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          {/* Meta */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-dark-800/50 rounded-lg p-3">
              <p className="text-xs text-dark-500">Duration</p>
              <p className="font-medium text-white">{call.duration_seconds ? `${Math.floor(call.duration_seconds / 60)}m ${call.duration_seconds % 60}s` : '—'}</p>
            </div>
            <div className="bg-dark-800/50 rounded-lg p-3">
              <p className="text-xs text-dark-500">Sentiment</p>
              <p className={`font-medium ${sentimentColor(call.sentiment_score)}`}>
                {call.sentiment_score ? `${Math.round(call.sentiment_score * 100)}%` : '—'}
              </p>
            </div>
            <div className="bg-dark-800/50 rounded-lg p-3">
              <p className="text-xs text-dark-500">Disposition</p>
              <p className="font-medium text-white capitalize">{call.disposition || call.status}</p>
            </div>
          </div>

          {/* Summary */}
          {(call.ai_summary || recording?.summary) && (
            <div className="bg-dark-800/50 rounded-lg p-3">
              <p className="text-xs text-dark-500 mb-1">AI Summary</p>
              <p className="text-sm text-dark-200">{call.ai_summary || recording?.summary}</p>
            </div>
          )}

          {/* Transcript */}
          <div>
            <p className="text-sm font-medium text-white mb-2">Conversation Transcript</p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(recording?.messages as Array<{ role: string; content: string; timestamp: string }> || call.messages)?.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === 'assistant' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${msg.role === 'assistant' ? 'bg-brand-900/50 text-brand-400' : 'bg-dark-700 text-dark-300'}`}>
                    {msg.role === 'assistant' ? 'AI' : 'C'}
                  </div>
                  <div className={`max-w-xs rounded-lg px-3 py-2 text-sm ${msg.role === 'assistant' ? 'bg-brand-900/30 text-brand-200 text-right' : 'bg-dark-800 text-dark-200'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {!recording?.messages?.length && !call.messages?.length && (
                <p className="text-dark-500 text-sm text-center py-4">No transcript available</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const DISP_COLORS: Record<string, string> = {
  resolved: 'badge-green', escalated: 'badge-red', pending: 'badge-yellow',
  transferred: 'badge-blue', no_answer: 'badge-gray', completed: 'badge-green',
};

export default function CallsPage() {
  const [callsList, setCallsList] = useState<Call[]>([]);
  const [filtered, setFiltered] = useState<Call[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [detailCall, setDetailCall] = useState<Call | null>(null);

  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    let result = callsList;
    if (typeFilter !== 'all') result = result.filter(c => c.call_type === typeFilter);
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(c => c.call_id.toLowerCase().includes(s) || c.customer_name.toLowerCase().includes(s) || c.booking_id?.toLowerCase().includes(s));
    }
    setFiltered(result);
  }, [search, typeFilter, callsList]);

  const loadData = async () => {
    try {
      const data = await api.getCalls({ recent: '200' });
      setCallsList(data as Call[]);
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Call Logs</h1>
          <p className="text-dark-400 text-sm">{filtered.length} calls</p>
        </div>
        <button onClick={() => api.exportCalls()} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Export
        </button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} className="input pl-9" placeholder="Search calls..." />
        </div>
        <div className="flex gap-1 bg-dark-900 border border-dark-800 rounded-lg p-1">
          {['all', 'inbound', 'outbound'].map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`px-3 py-1 rounded text-xs capitalize transition-colors ${typeFilter === t ? 'bg-brand-600/30 text-brand-300' : 'text-dark-400 hover:text-dark-200'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-dark-800">
              <tr>
                {['Call ID', 'Customer', 'Type', 'Agent', 'Duration', 'Sentiment', 'Status', 'Time', 'Details'].map(h => (
                  <th key={h} className="text-left table-header px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-dark-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-dark-500">No calls found</td></tr>
              ) : filtered.map(call => (
                <tr key={call.call_id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-brand-400">{call.call_id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{call.customer_name}</div>
                    {call.booking_id && <div className="text-xs text-dark-500">{call.booking_id}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1.5 text-xs ${call.call_type === 'inbound' ? 'text-blue-400' : 'text-brand-400'}`}>
                      {call.call_type === 'inbound' ? <PhoneIncoming className="w-3.5 h-3.5" /> : <PhoneOutgoing className="w-3.5 h-3.5" />}
                      {call.call_type}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-dark-400">{call.agent_id}</td>
                  <td className="px-4 py-3 text-xs text-dark-300">
                    {call.duration_seconds ? (
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.floor(call.duration_seconds / 60)}m {call.duration_seconds % 60}s
                      </div>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {call.sentiment_score != null ? (
                      <div className="flex items-center gap-2">
                        <div className="w-12 bg-dark-800 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${call.sentiment_score > 0.6 ? 'bg-emerald-500' : call.sentiment_score > 0.4 ? 'bg-amber-500' : 'bg-red-500'}`}
                            style={{ width: `${call.sentiment_score * 100}%` }} />
                        </div>
                        <span className="text-xs text-dark-400">{Math.round(call.sentiment_score * 100)}%</span>
                      </div>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${DISP_COLORS[call.disposition || ''] || DISP_COLORS[call.status] || 'badge-gray'}`}>
                      {call.disposition || call.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-dark-500">
                    {new Date(call.started_at).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setDetailCall(call)} className="btn-ghost p-1.5 text-blue-400" title="View Details">
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detailCall && <CallDetailModal call={detailCall} onClose={() => setDetailCall(null)} />}
    </div>
  );
}
