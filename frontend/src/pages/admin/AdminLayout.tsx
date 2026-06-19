import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, Users, BookOpen, Phone, Bot, Tag, Settings,
  LogOut, PhoneCall, ChevronRight, Shield
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Analytics } from '../../types';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/bookings', icon: BookOpen, label: 'Bookings' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/agents', icon: Bot, label: 'AI Agents' },
  { to: '/admin/categories', icon: Tag, label: 'Categories & Scripts' },
  { to: '/admin/calls', icon: Phone, label: 'Call Logs' },
  { to: '/admin/users', icon: Shield, label: 'Users & Access' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    api.getAnalytics().then(d => setAnalytics(d as Analytics)).catch(() => {});
    const interval = setInterval(() => {
      api.getAnalytics().then(d => setAnalytics(d as Analytics)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl flex items-center justify-center shadow-md">
              <PhoneCall className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Rentelo AI</h1>
              <p className="text-xs text-slate-500 font-medium">Admin Panel</p>
            </div>
          </div>
        </div>

        {analytics && (
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-center">
                <div className="text-xl font-bold text-emerald-700">{analytics.active_calls}</div>
                <div className="text-xs text-emerald-600 font-medium">Live Calls</div>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-2.5 text-center">
                <div className="text-xl font-bold text-amber-700">{analytics.overdue_bookings}</div>
                <div className="text-xs text-amber-600 font-medium">Overdue</div>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon className="w-4.5 h-4.5 shrink-0" style={{ width: 18, height: 18 }} />
              <span>{label}</span>
              <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-40" />
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <button
            onClick={() => navigate('/call-console')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-brand-600 to-brand-700 rounded-xl text-white hover:from-brand-500 hover:to-brand-600 transition-all text-sm font-semibold shadow-md"
          >
            <PhoneCall className="w-4 h-4" />
            Call Console
          </button>
        </div>

        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-2.5">
            <div className="w-9 h-9 rounded-full bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-sm">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
            </div>
            <button onClick={handleLogout} className="btn-ghost p-2 rounded-lg" title="Logout">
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
