import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LayoutDashboard, Phone, BookOpen, LogOut, PhoneCall, ChevronRight, Activity } from 'lucide-react';
import { useEffect, useState } from 'react';
import { wsManager } from '../../services/api';

export default function MonitorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [liveCalls, setLiveCalls] = useState(0);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    wsManager.connect(() => {
      setConnected(true);
      wsManager.registerMonitor();
    });

    const off1 = wsManager.on('active_calls', (data: object) => {
      const d = data as { calls: object[] };
      setLiveCalls(d.calls?.length || 0);
    });
    const off2 = wsManager.on('call_update', (data: object) => {
      const d = data as { event: string };
      if (d.event === 'call_started') setLiveCalls(p => p + 1);
      if (d.event === 'call_ended') setLiveCalls(p => Math.max(0, p - 1));
    });

    return () => { off1(); off2(); };
  }, []);

  const navItems = [
    { to: '/monitor', icon: LayoutDashboard, label: 'Overview', end: true },
    { to: '/monitor/calls', icon: Phone, label: 'Live Calls' },
    { to: '/monitor/bookings', icon: BookOpen, label: 'Bookings' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className="w-60 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Monitor</h1>
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-red-400'}`} />
                <p className="text-xs text-slate-500 font-medium">{connected ? 'Live Connected' : 'Connecting...'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-b border-slate-100">
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <span className="text-sm text-slate-600 font-medium">Live Calls</span>
            <div className="flex items-center gap-2">
              {liveCalls > 0 && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
              <span className="text-lg font-bold text-slate-900">{liveCalls}</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Icon className="w-4.5 h-4.5 shrink-0" style={{ width: 18, height: 18 }} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2">
          <button onClick={() => navigate('/call-console')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-brand-600 to-brand-700 rounded-xl text-white hover:from-brand-500 hover:to-brand-600 transition-all text-sm font-semibold shadow-md">
            <PhoneCall className="w-4 h-4" /> Call Console
          </button>
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 text-xs font-bold">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
              <p className="text-xs text-slate-500">Monitoring</p>
            </div>
            <button onClick={() => { logout(); navigate('/login'); }} className="btn-ghost p-2">
              <LogOut className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-slate-50">
        <Outlet />
      </main>
    </div>
  );
}
