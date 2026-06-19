import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Agent, Category } from '../../types';
import { Plus, Edit2, Bot, Mic, X, Check, ToggleLeft, ToggleRight } from 'lucide-react';

const VOICE_OPTIONS = ['nova', 'shimmer', 'alloy', 'echo', 'fable', 'onyx'];
const VOICES_DESC: Record<string, string> = {
  nova: 'Warm, professional female', shimmer: 'Calm, reassuring female',
  alloy: 'Clear, energetic neutral', echo: 'Deep, authoritative male',
  fable: 'Expressive, storytelling', onyx: 'Rich, confident male',
};

function AgentModal({ agent, categories, onClose, onSave }: {
  agent?: Agent; categories: Category[];
  onClose: () => void; onSave: (data: object) => void;
}) {
  const [form, setForm] = useState<Partial<Agent>>(agent || {
    name: '', gender: 'female', voice_type: 'nova', language: 'en',
    personality: '', specialization: 'outbound', campaign_types: [],
    active: true, avatar_color: '#6366f1',
    system_prompt: 'You are a professional AI customer support agent for Rentelo vehicle rental. Be empathetic, efficient, and always prioritize customer satisfaction.',
  });

  const toggleCampaign = (catId: string) => {
    const current = form.campaign_types || [];
    setForm(p => ({
      ...p,
      campaign_types: current.includes(catId) ? current.filter(c => c !== catId) : [...current, catId]
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-900">{agent ? 'Edit Agent' : 'Create AI Agent'}</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Agent Name</label>
              <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="input" placeholder="Priya" />
            </div>
            <div>
              <label className="label">Gender</label>
              <select value={form.gender} onChange={e => setForm(p => ({ ...p, gender: e.target.value as 'male' | 'female' }))} className="input">
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Voice Type</label>
            <div className="grid grid-cols-3 gap-2">
              {VOICE_OPTIONS.map(v => (
                <button key={v} onClick={() => setForm(p => ({ ...p, voice_type: v }))}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${form.voice_type === v ? 'bg-brand-600/20 border-brand-500' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <Mic className="w-3 h-3 text-brand-700" />
                    <span className="text-sm font-medium text-slate-900 capitalize">{v}</span>
                    {form.voice_type === v && <Check className="w-3 h-3 text-brand-700 ml-auto" />}
                  </div>
                  <p className="text-xs text-slate-600">{VOICES_DESC[v]}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Language</label>
              <select value={form.language} onChange={e => setForm(p => ({ ...p, language: e.target.value }))} className="input">
                {['en', 'hi', 'kn', 'te', 'ta'].map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Specialization</label>
              <select value={form.specialization} onChange={e => setForm(p => ({ ...p, specialization: e.target.value as 'inbound' | 'outbound' | 'both' }))} className="input">
                <option value="outbound">Outbound</option>
                <option value="inbound">Inbound</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Avatar Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.avatar_color || '#6366f1'} onChange={e => setForm(p => ({ ...p, avatar_color: e.target.value }))} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border border-slate-200" />
              <div className="w-10 h-10 rounded-full" style={{ backgroundColor: form.avatar_color || '#6366f1' }} />
              <span className="text-slate-600 text-sm">{form.avatar_color}</span>
            </div>
          </div>

          <div>
            <label className="label">Personality Description</label>
            <textarea value={form.personality || ''} onChange={e => setForm(p => ({ ...p, personality: e.target.value }))}
              className="input min-h-16 resize-none" placeholder="Describe the agent's personality and communication style..." />
          </div>

          <div>
            <label className="label">System Prompt (AI Behavior Instructions)</label>
            <textarea value={form.system_prompt || ''} onChange={e => setForm(p => ({ ...p, system_prompt: e.target.value }))}
              className="input min-h-24 resize-none font-mono text-xs" placeholder="You are..." />
          </div>

          <div>
            <label className="label">Assigned Campaign Categories</label>
            <div className="grid grid-cols-2 gap-2">
              {categories.map(cat => (
                <label key={cat.category_id} className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  (form.campaign_types || []).includes(cat.category_id) ? 'bg-brand-600/10 border-brand-600/40' : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <input type="checkbox" checked={(form.campaign_types || []).includes(cat.category_id)}
                    onChange={() => toggleCampaign(cat.category_id)} className="w-4 h-4" />
                  <div>
                    <div className="text-sm text-slate-900">{cat.name}</div>
                    <div className="text-xs text-slate-600 capitalize">{cat.type}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={() => { onSave(form); onClose(); }} className="btn-primary flex-1">
              {agent ? 'Save Changes' : 'Create Agent'}
            </button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AgentsPage() {
  const [agentsList, setAgentsList] = useState<Agent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editAgent, setEditAgent] = useState<Agent | undefined>();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [a, c] = await Promise.all([api.getAgents(), api.getCategories()]);
    setAgentsList(a as Agent[]);
    setCategories(c as Category[]);
  };

  const handleSave = async (data: object) => {
    if (editAgent) {
      await api.updateAgent(editAgent.agent_id, data);
    } else {
      await api.createAgent(data);
    }
    setEditAgent(undefined);
    loadData();
  };

  const toggleActive = async (agent: Agent) => {
    await api.updateAgent(agent.agent_id, { active: !agent.active });
    loadData();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Agents</h1>
          <p className="text-slate-600 text-sm">{agentsList.filter(a => a.active).length} active agents</p>
        </div>
        <button onClick={() => { setEditAgent(undefined); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Create Agent
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agentsList.map(agent => (
          <div key={agent.agent_id} className={`card p-4 ${!agent.active ? 'opacity-60' : ''}`}>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-slate-900 text-lg flex-shrink-0"
                style={{ backgroundColor: agent.avatar_color + '40', border: `2px solid ${agent.avatar_color}60` }}>
                <span style={{ color: agent.avatar_color }}>{agent.name.charAt(0)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{agent.name}</h3>
                  <span className={`badge ${agent.active ? 'badge-green' : 'badge-gray'} text-xs`}>
                    {agent.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 capitalize">{agent.specialization} · {agent.voice_type} voice</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => { setEditAgent(agent); setShowModal(true); }} className="btn-ghost p-1.5">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => toggleActive(agent)} className="btn-ghost p-1.5">
                  {agent.active ? <ToggleRight className="w-4 h-4 text-emerald-700" /> : <ToggleLeft className="w-4 h-4 text-slate-600" />}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-4 line-clamp-2">{agent.personality}</p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-slate-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-slate-900">{agent.calls_handled}</div>
                <div className="text-xs text-slate-600">Calls Handled</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-emerald-700">{Math.round(agent.success_rate * 100)}%</div>
                <div className="text-xs text-slate-600">Success Rate</div>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-600 mb-1.5">Assigned Categories</p>
              <div className="flex flex-wrap gap-1">
                {agent.campaign_types.length === 0 ? (
                  <span className="text-xs text-slate-500">None assigned</span>
                ) : agent.campaign_types.map(catId => {
                  const cat = categories.find(c => c.category_id === catId);
                  return cat ? (
                    <span key={catId} className="badge badge-purple text-xs">{cat.name}</span>
                  ) : null;
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {(showModal || editAgent) && (
        <AgentModal
          agent={editAgent}
          categories={categories}
          onClose={() => { setShowModal(false); setEditAgent(undefined); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
