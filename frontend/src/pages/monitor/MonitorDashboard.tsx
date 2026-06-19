import { useState, useEffect } from 'react';
import { api, wsManager } from '../../services/api';
import { Analytics, Call } from '../../types';
import { Phone, TrendingUp, AlertTriangle, CheckCircle, PhoneIncoming, PhoneOutgoing, Activity, Clock } from 'lucide-react';

export default function MonitorDashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recentCalls, setRecentCalls] = useState<Call[]>([]);
  const [liveEvents, setLiveEvents] = useState<{ id: string; type: string; text: string; time: string }[]>([]);

  useEffect(() => {
    loadData();
    const iv = setInterval(loadData, 15000);

    const offAll = wsManager.on('*', (data: object) => {
      const d = data as { type: string; event?: string; call_id?: string; call?: Call };
      if (['call_update', 'call_scheduled', 'transfer_alert'].includes(d.type)) {
        const event = {
          id: Date.now().toString(),
          type: d.event || d.type,
          text: d.type === 'transfer_alert' ? `Transfer alert: ${d.call_id}` :
                d.event === 'call_started' ? `New call started: ${d.call?.customer_name || d.call_id}` :
                d.event === 'call_ended' ? `Call ended: ${d.call_id}` :
                `${d.type}: ${d.call_id || ''}`,
          time: new Date().toLocaleTimeString('en-IN')
        };
        setLiveEvents(prev => [event, ...prev].slice(0, 20));
        loadData();
      }
    });

    return () => { clearInterval(iv); offAll(); };
  }, []);

  const loadData = async () => {
    try {
      const [a, c] = await Promise.all([api.getAnalytics(), api.getCalls({ recent: '10' })]);
      setAnalytics(a as Analytics);
      setRecentCalls(c as Call[]);
    } catch {}
  };

  const sentimentBar = (score: number) => (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-slate-200 rounded-full h-2">
        <div className={`h-2 rounded-full transition-all ${score > 0.6 ? 'bg-emerald-500' : score > 0.4 ? 'bg-amber-500' : 'bg-red-500'}`}
          style={{ width: `${score * 100}%` }} />
      </div>
      <span className="text-xs text-slate-600 w-8">{Math.round(score * 100)}%</span>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monitor Overview</h1>
          <p className="text-slate-600 text-sm">Real-time operations view</p>
        </div>
        <div className="flex items-center gap-1.5 bg-emerald-900/20 border border-emerald-800/40 text-emerald-700 text-xs px-3 py-1.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live Monitoring
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Activity, label: 'Live Calls', value: analytics?.active_calls || 0, color: 'text-emerald-700', bg: 'bg-emerald-900/20 border-emerald-800/40' },
          { icon: Phone, label: 'Total Today', value: analytics?.total_calls || 0, color: 'text-brand-700', bg: 'bg-brand-900/20 border-brand-800/40' },
          { icon: CheckCircle, label: 'Resolved', value: `${Math.round((analytics?.resolution_rate || 0) * 100)}%`, color: 'text-blue-700', bg: 'bg-blue-900/20 border-blue-800/40' },
          { icon: AlertTriangle, label: 'Overdue', value: analytics?.overdue_bookings || 0, color: 'text-amber-700', bg: 'bg-amber-900/20 border-amber-800/40' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="card p-4">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${bg} mb-3`}>
              <Icon className={`w-4.5 h-4.5 ${color}`} style={{ width: 18, height: 18 }} />
            </div>
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-sm text-slate-600">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent calls feed */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Phone className="w-4 h-4 text-brand-700" /> Recent Calls
          </h3>
          <div className="space-y-2">
            {recentCalls.length === 0 ? (
              <p className="text-slate-600 text-sm text-center py-6">No calls yet</p>
            ) : recentCalls.map(call => (
              <div key={call.call_id} className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-lg">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${call.call_type === 'inbound' ? 'bg-blue-900/40' : 'bg-brand-900/40'}`}>
                  {call.call_type === 'inbound' ? <PhoneIncoming className="w-3.5 h-3.5 text-blue-700" /> : <PhoneOutgoing className="w-3.5 h-3.5 text-brand-700" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{call.customer_name}</p>
                  <p className="text-xs text-slate-600">{call.call_id}</p>
                  {call.sentiment_score != null && sentimentBar(call.sentiment_score)}
                </div>
                <div className="text-right">
                  <span className={`badge text-xs ${call.disposition === 'resolved' ? 'badge-green' : call.disposition === 'escalated' ? 'badge-red' : call.status === 'active' ? 'badge-blue' : 'badge-gray'}`}>
                    {call.disposition || call.status}
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(call.started_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live event stream */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-700" /> Live Event Stream
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-none">
            {liveEvents.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-slate-600 text-sm">Waiting for events...</div>
                <div className="flex items-center justify-center gap-1 mt-2">
                  {[0.3, 0.5, 0.7, 0.5, 0.3].map((h, i) => (
                    <div key={i} className="wave-bar w-1 bg-emerald-600/40 rounded-full" style={{ height: `${h * 20}px` }} />
                  ))}
                </div>
              </div>
            ) : liveEvents.map(event => (
              <div key={event.id} className="flex items-start gap-2.5 p-2 bg-slate-50 rounded-lg animate-fade-in">
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                  event.type === 'call_started' ? 'bg-emerald-400' :
                  event.type === 'call_ended' ? 'bg-slate-400' :
                  event.type === 'transfer_alert' ? 'bg-red-400' : 'bg-brand-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800 truncate">{event.text}</p>
                  <p className="text-xs text-slate-500">{event.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
