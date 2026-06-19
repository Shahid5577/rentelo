import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PhoneCall, Shield, Zap } from 'lucide-react';

export default function LoginPage() {
  const { user, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch {
      setError('Invalid credentials. Try admin/admin123 or monitor1/monitor123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-900/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-900/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-600/20 border border-brand-600/30 rounded-2xl mb-4">
            <PhoneCall className="w-8 h-8 text-brand-700" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Rentelo AI</h1>
          <p className="text-slate-600 mt-1 text-sm">Agent Operations Platform</p>
        </div>

        {/* Features strip */}
        <div className="flex gap-4 mb-6">
          {[
            { icon: Zap, label: 'Real-time AI Calls' },
            { icon: Shield, label: 'Secure & Monitored' },
            { icon: PhoneCall, label: 'Inbound & Outbound' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex-1 bg-white border border-slate-200 rounded-lg p-2 text-center">
              <Icon className="w-4 h-4 text-brand-700 mx-auto mb-1" />
              <p className="text-slate-600 text-xs">{label}</p>
            </div>
          ))}
        </div>

        {/* Login form */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-5">Sign In</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="input"
                placeholder="admin or monitor1"
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                required
              />
            </div>
            {error && (
              <div className="bg-red-900/20 border border-red-800/50 text-red-700 text-sm px-3 py-2 rounded-lg">
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-center">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-slate-600 text-xs mb-2">Demo credentials:</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { role: 'Admin', creds: 'admin / admin123' },
                { role: 'Monitor', creds: 'monitor1 / monitor123' },
              ].map(({ role, creds }) => (
                <div key={role} className="bg-slate-50 rounded-lg p-2">
                  <p className="text-slate-700 text-xs font-medium">{role}</p>
                  <p className="text-slate-600 text-xs font-mono">{creds}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
