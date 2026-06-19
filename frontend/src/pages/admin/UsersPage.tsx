import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { User, Agent } from '../../types';
import { Plus, Edit2, Trash2, X, Shield, Eye } from 'lucide-react';

function UserModal({ user, agents, onClose, onSave }: {
  user?: User; agents: Agent[]; onClose: () => void; onSave: (data: object) => void;
}) {
  const [form, setForm] = useState<Partial<User & { password?: string }>>(user || {
    username: '', name: '', email: '', role: 'monitoring', active: true,
    permissions: ['view_calls', 'view_bookings', 'add_notes', 'view_customers'],
    agent_access: [],
    password: '',
  });

  const allPerms = ['view_calls', 'view_bookings', 'add_notes', 'view_customers', 'manage_agents', 'manage_categories', 'manage_users'];

  const togglePerm = (p: string) => {
    const cur = form.permissions || [];
    setForm(prev => ({ ...prev, permissions: cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p] }));
  };

  const toggleAgent = (agentId: string) => {
    const cur = form.agent_access || [];
    setForm(prev => ({ ...prev, agent_access: cur.includes(agentId) ? cur.filter(x => x !== agentId) : [...cur, agentId] }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-900">{user ? 'Edit User' : 'Add User'}</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="input" placeholder="Rajesh Kumar" />
            </div>
            <div>
              <label className="label">Username</label>
              <input value={form.username || ''} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} className="input" placeholder="rajesh" />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input value={form.email || ''} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="input" placeholder="rajesh@rentelo.in" />
          </div>
          {!user && (
            <div>
              <label className="label">Password</label>
              <input type="password" value={(form as { password?: string }).password || ''} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} className="input" placeholder="Set initial password" />
            </div>
          )}
          <div>
            <label className="label">Role</label>
            <div className="flex gap-2">
              {['admin', 'monitoring'].map(r => (
                <button key={r} onClick={() => setForm(p => ({ ...p, role: r as 'admin' | 'monitoring' }))}
                  className={`flex-1 py-2 rounded-lg border text-sm capitalize transition-colors ${form.role === r ? 'bg-brand-50 border border-brand-200 text-slate-900 font-semibold' : 'border-slate-200 text-slate-600'}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>

          {form.role === 'monitoring' && (
            <>
              <div>
                <label className="label">Permissions</label>
                <div className="grid grid-cols-2 gap-2">
                  {allPerms.map(p => (
                    <label key={p} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer text-sm transition-colors ${
                      (form.permissions || []).includes(p) ? 'bg-brand-600/10 border-brand-600/40 text-slate-900' : 'border-slate-200 text-slate-600'
                    }`}>
                      <input type="checkbox" checked={(form.permissions || []).includes(p)}
                        onChange={() => togglePerm(p)} className="w-3.5 h-3.5" />
                      <span className="capitalize text-xs">{p.replace(/_/g, ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Agent Access</label>
                <div className="space-y-2">
                  {agents.map(a => (
                    <label key={a.agent_id} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                      (form.agent_access || []).includes(a.agent_id) ? 'bg-emerald-900/20 border-emerald-800/40' : 'border-slate-200'
                    }`}>
                      <input type="checkbox" checked={(form.agent_access || []).includes(a.agent_id)}
                        onChange={() => toggleAgent(a.agent_id)} className="w-4 h-4" />
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: a.avatar_color + '40', color: a.avatar_color }}>
                        {a.name.charAt(0)}
                      </div>
                      <span className="text-sm text-slate-900">{a.name}</span>
                      <span className="text-xs text-slate-600 capitalize ml-auto">{a.specialization}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <button onClick={() => { onSave(form); onClose(); }} className="btn-primary flex-1">
              {user ? 'Save Changes' : 'Create User'}
            </button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [usersList, setUsersList] = useState<User[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | undefined>();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [u, a] = await Promise.all([api.getUsers(), api.getAgents()]);
    setUsersList(u as User[]);
    setAgents(a as Agent[]);
  };

  const handleSave = async (data: object) => {
    if (editUser) await api.updateUser(editUser.user_id, data);
    else await api.createUser(data);
    setEditUser(undefined);
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this user?')) return;
    await api.deleteUser(id);
    loadData();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users & Access</h1>
          <p className="text-slate-600 text-sm">Manage admin and monitoring users</p>
        </div>
        <button onClick={() => { setEditUser(undefined); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {usersList.map(u => (
          <div key={u.user_id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-slate-900 ${u.role === 'admin' ? 'bg-brand-600/30 border border-brand-600/50' : 'bg-blue-600/20 border border-blue-600/30'}`}>
                {u.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{u.name}</h3>
                  <span className={`badge ${u.role === 'admin' ? 'badge-red' : 'badge-blue'} capitalize`}>
                    {u.role === 'admin' ? <Shield className="w-3 h-3 mr-1 inline" /> : <Eye className="w-3 h-3 mr-1 inline" />}
                    {u.role}
                  </span>
                  <span className={`badge ${u.active ? 'badge-green' : 'badge-gray'}`}>{u.active ? 'Active' : 'Inactive'}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">@{u.username} · {u.email}</p>

                {u.role === 'monitoring' && (
                  <div className="mt-2">
                    <p className="text-xs text-slate-500 mb-1">Permissions:</p>
                    <div className="flex flex-wrap gap-1">
                      {(u.permissions || []).map(p => (
                        <span key={p} className="badge badge-gray text-xs">{p.replace(/_/g, ' ')}</span>
                      ))}
                    </div>
                  </div>
                )}

                {u.agent_access && u.agent_access.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-slate-500 mb-1">Agent Access:</p>
                    <div className="flex flex-wrap gap-1">
                      {u.agent_access.map(agentId => {
                        const agent = agents.find(a => a.agent_id === agentId);
                        return agent ? (
                          <span key={agentId} className="badge badge-purple text-xs">{agent.name}</span>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-1">
                <button onClick={() => { setEditUser(u); setShowModal(true); }} className="btn-ghost p-1.5">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleDelete(u.user_id)} className="btn-ghost p-1.5 text-red-700">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(showModal || editUser) && (
        <UserModal
          user={editUser}
          agents={agents}
          onClose={() => { setShowModal(false); setEditUser(undefined); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
