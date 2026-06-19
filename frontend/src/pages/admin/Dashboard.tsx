import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Analytics, Call, Booking } from '../../types';
import {
  Phone, Users, BookOpen, TrendingUp, AlertTriangle,
  CheckCircle, Clock, ArrowUpRight, PhoneIncoming,
  PhoneOutgoing, Activity, Bot
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

function StatCard({ icon: Icon, label, value, sub, color = 'brand' }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string;
}) {
  const colors: Record<string, string> = {
    brand: 'text-brand-600 bg-brand-50 border-brand-200',
    green: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    amber: 'text-amber-600 bg-amber-50 border-amber-200',
    blue: 'text-blue-600 bg-blue-50 border-blue-200',
    red: 'text-red-600 bg-red-50 border-red-200',
    purple: 'text-purple-600 bg-purple-50 border-purple-200',
  };
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${colors[color]}`}>
        <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
      </div>
      <div className="text-2xl font-bold text-slate-900 mt-2">{value}</div>
      <div className="text-sm text-slate-600">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recentCalls, setRecentCalls] = useState<Call[]>([]);
  const [overdueBookings, setOverdueBookings] = useState<Booking[]>([]);
  const [timeline, setTimeline] = useState<object[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const iv = setInterval(loadData, 30000);
    return () => clearInterval(iv);
  }, []);

  const loadData = async () => {
    try {
      const [a, c, o, t] = await Promise.all([
        api.getAnalytics(),
        api.getCalls({ recent: '20' }),
        api.getOverdueBookings(),
        api.getCallsTimeline(),
      ]);
      setAnalytics(a as Analytics);
      setRecentCalls((c as Call[]).slice(0, 8));
      setOverdueBookings((o as Booking[]).slice(0, 5));
      setTimeline(t as object[]);
    } catch {}
    finally { setLoading(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-slate-600">Loading dashboard...</div>
    </div>
  );

  const pieData = analytics ? [
    { name: 'Active', value: analytics.active_bookings, color: '#10b981' },
    { name: 'Overdue', value: analytics.overdue_bookings, color: '#f59e0b' },
    { name: 'Returned', value: analytics.returned_bookings, color: '#6366f1' },
  ] : [];

  const sentimentPct = Math.round((analytics?.avg_sentiment || 0.5) * 100);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600 text-sm mt-0.5">Rentelo AI Operations Overview</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-1.5 rounded-full font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            System Live
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Phone} label="Total Calls" value={analytics?.total_calls || 0} sub={`${analytics?.active_calls || 0} live`} color="brand" />
        <StatCard icon={BookOpen} label="Active Bookings" value={analytics?.active_bookings || 0} sub={`${analytics?.overdue_bookings || 0} overdue`} color="green" />
        <StatCard icon={Users} label="Customers" value={analytics?.total_customers || 0} color="blue" />
        <StatCard icon={TrendingUp} label="Resolution Rate" value={`${Math.round((analytics?.resolution_rate || 0) * 100)}%`} color="purple" />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={PhoneIncoming} label="Inbound Calls" value={analytics?.inbound_calls || 0} color="blue" />
        <StatCard icon={PhoneOutgoing} label="Outbound Calls" value={analytics?.outbound_calls || 0} color="brand" />
        <StatCard icon={CheckCircle} label="Resolved" value={`${Math.round((analytics?.resolution_rate || 0) * 100)}%`} color="green" />
        <StatCard icon={Activity} label="Avg Sentiment" value={`${sentimentPct}%`} sub={sentimentPct > 60 ? 'Positive' : sentimentPct > 40 ? 'Neutral' : 'Negative'} color={sentimentPct > 60 ? 'green' : sentimentPct > 40 ? 'amber' : 'red'} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Timeline chart */}
        <div className="card p-4 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Call Activity Timeline</h3>
          {timeline.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="total" stroke="#f43f5e" strokeWidth={2} dot={false} name="Total" />
                <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={false} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-600 text-sm">
              No call data yet. Start making calls to see analytics.
            </div>
          )}
        </div>

        {/* Bookings pie */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Booking Status</h3>
          {pieData.some(d => d.value > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map(d => (
                  <div key={d.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-slate-600">{d.name}</span>
                    </div>
                    <span className="font-medium text-slate-900">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-600 text-sm">No booking data</div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent calls */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Recent Calls</h3>
            <button onClick={() => navigate('/admin/calls')} className="text-xs text-brand-700 hover:text-brand-800 flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2">
            {recentCalls.length === 0 ? (
              <div className="text-slate-600 text-sm py-4 text-center">No calls yet</div>
            ) : recentCalls.map(call => (
              <div key={call.call_id} className="flex items-center gap-3 py-2 border-b border-slate-200/50 last:border-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  call.call_type === 'inbound' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-brand-900/40 text-brand-700'
                }`}>
                  {call.call_type === 'inbound' ? <PhoneIncoming className="w-3.5 h-3.5" /> : <PhoneOutgoing className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{call.customer_name}</p>
                  <p className="text-xs text-slate-600">{call.call_id}</p>
                </div>
                <div className="text-right">
                  <span className={`badge ${
                    call.disposition === 'resolved' ? 'badge-green' :
                    call.disposition === 'escalated' ? 'badge-red' :
                    call.status === 'active' ? 'badge-blue' : 'badge-gray'
                  }`}>
                    {call.disposition || call.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Overdue bookings */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              Overdue Bookings
            </h3>
            <button onClick={() => navigate('/admin/bookings')} className="text-xs text-brand-700 hover:text-brand-800 flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2">
            {overdueBookings.length === 0 ? (
              <div className="text-slate-600 text-sm py-4 text-center">No overdue bookings 🎉</div>
            ) : overdueBookings.map(b => (
              <div key={b.booking_id} className="flex items-center gap-3 py-2 border-b border-slate-200/50 last:border-0">
                <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{b.booking_id}</p>
                  <p className="text-xs text-slate-600">{b.vehicle_model}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-red-700">₹{b.total_due.toLocaleString()}</p>
                  <span className={`badge ${b.risk_score === 'high' ? 'badge-red' : b.risk_score === 'medium' ? 'badge-yellow' : 'badge-green'}`}>
                    {b.risk_score} risk
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
