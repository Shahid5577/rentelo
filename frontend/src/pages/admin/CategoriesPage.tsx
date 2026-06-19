import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Category } from '../../types';
import { Plus, Edit2, Trash2, X, Clock, PhoneOutgoing, PhoneIncoming, ToggleLeft, ToggleRight } from 'lucide-react';

function CategoryModal({ cat, onClose, onSave }: {
  cat?: Category; onClose: () => void; onSave: (data: object) => void;
}) {
  const [form, setForm] = useState<Partial<Category>>(cat || {
    name: '', type: 'outbound', trigger: 'before_drop', offset_hours: 24,
    priority: 2, description: '', active: true,
    script: 'Hello {{customer_name}}, this is Rentelo calling. Your {{vehicle_model}} booking is due on {{due_date}}. Press 1 to extend, Press 2 to confirm return, Press 0 for an agent.',
    ivr_options: {
      '1': { label: 'Extend Booking', action: 'extend_booking' },
      '2': { label: 'Confirm Return', action: 'confirm_drop' },
      '0': { label: 'Agent', action: 'transfer_human' },
    },
  });

  const [ivrJson, setIvrJson] = useState(JSON.stringify(form.ivr_options, null, 2));

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-900">{cat ? 'Edit Category' : 'Create Category'}</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category Name</label>
              <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="input" placeholder="Drop Reminder" />
            </div>
            <div>
              <label className="label">Priority (1=Critical, 5=Low)</label>
              <input type="number" min={1} max={5} value={form.priority || 2}
                onChange={e => setForm(p => ({ ...p, priority: parseInt(e.target.value) }))} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <input value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="input" placeholder="Brief description of this category" />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Call Type</label>
              <div className="flex gap-2">
                {['outbound', 'inbound'].map(t => (
                  <button key={t} onClick={() => setForm(p => ({ ...p, type: t as 'inbound' | 'outbound' }))}
                    className={`flex-1 py-2 rounded-lg border text-sm capitalize transition-colors ${form.type === t ? 'bg-brand-50 border border-brand-200 text-slate-900 font-semibold' : 'border-slate-200 text-slate-600'}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Trigger</label>
              <select value={form.trigger || 'before_drop'} onChange={e => setForm(p => ({ ...p, trigger: e.target.value as Category['trigger'] }))} className="input">
                <option value="before_pickup">Before Pickup</option>
                <option value="before_drop">Before Drop</option>
                <option value="after_drop">After Drop</option>
                <option value="after_pickup">After Pickup</option>
              </select>
            </div>
            <div>
              <label className="label">Offset Hours</label>
              <input type="number" min={0} value={form.offset_hours || 0}
                onChange={e => setForm(p => ({ ...p, offset_hours: parseInt(e.target.value) }))} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Call Script</label>
            <p className="text-xs text-slate-600 mb-2">
              Use variables: {'{{customer_name}} {{vehicle_model}} {{due_date}} {{total_due}} {{pickup_hub}} {{pickup_date}} {{pickup_time}} {{due_time}} {{payment_due}}'}
            </p>
            <textarea value={form.script || ''} onChange={e => setForm(p => ({ ...p, script: e.target.value }))}
              className="input min-h-32 resize-none text-sm" placeholder="Hello {{customer_name}}, this is Rentelo calling..." />
          </div>

          <div>
            <label className="label">IVR Options (JSON)</label>
            <textarea value={ivrJson} onChange={e => {
              setIvrJson(e.target.value);
              try { setForm(p => ({ ...p, ivr_options: JSON.parse(e.target.value) })); } catch {}
            }} className="input min-h-28 resize-none font-mono text-xs" />
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={() => { onSave(form); onClose(); }} className="btn-primary flex-1">
              {cat ? 'Save Changes' : 'Create Category'}
            </button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const TRIGGER_LABEL: Record<string, string> = {
  before_pickup: 'Before Pickup', before_drop: 'Before Drop',
  after_drop: 'After Drop', after_pickup: 'After Pickup',
};

export default function CategoriesPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editCat, setEditCat] = useState<Category | undefined>();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setCats(await api.getCategories() as Category[]);
  };

  const handleSave = async (data: object) => {
    if (editCat) await api.updateCategory(editCat.category_id, data);
    else await api.createCategory(data);
    setEditCat(undefined);
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await api.deleteCategory(id);
    loadData();
  };

  const toggleActive = async (cat: Category) => {
    await api.updateCategory(cat.category_id, { active: !cat.active });
    loadData();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Categories & Scripts</h1>
          <p className="text-slate-600 text-sm">Manage call categories, scripts and automation rules</p>
        </div>
        <button onClick={() => { setEditCat(undefined); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="space-y-3">
        {cats.map(cat => (
          <div key={cat.category_id} className={`card p-4 ${!cat.active ? 'opacity-60' : ''}`}>
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${cat.type === 'outbound' ? 'bg-brand-900/30 border border-brand-800/40' : 'bg-blue-900/30 border border-blue-800/40'}`}>
                {cat.type === 'outbound' ? <PhoneOutgoing className="w-5 h-5 text-brand-700" /> : <PhoneIncoming className="w-5 h-5 text-blue-700" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-slate-900">{cat.name}</h3>
                  <span className={`badge ${cat.type === 'outbound' ? 'badge-purple' : 'badge-blue'}`}>{cat.type}</span>
                  <span className={`badge ${cat.active ? 'badge-green' : 'badge-gray'}`}>{cat.active ? 'Active' : 'Inactive'}</span>
                  <span className="badge badge-yellow">Priority {cat.priority}</span>
                </div>
                <p className="text-sm text-slate-600 mb-2">{cat.description}</p>
                
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  {cat.trigger && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {TRIGGER_LABEL[cat.trigger] || cat.trigger} · {cat.offset_hours}h offset
                    </div>
                  )}
                  <div>{Object.keys(cat.ivr_options || {}).length} IVR options</div>
                </div>

                <div className="mt-3 bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-600 mb-1">Script Preview</p>
                  <p className="text-xs text-slate-700 line-clamp-2">{cat.script}</p>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => toggleActive(cat)} className="btn-ghost p-1.5">
                  {cat.active ? <ToggleRight className="w-5 h-5 text-emerald-700" /> : <ToggleLeft className="w-5 h-5 text-slate-600" />}
                </button>
                <button onClick={() => { setEditCat(cat); setShowModal(true); }} className="btn-ghost p-1.5">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(cat.category_id)} className="btn-ghost p-1.5 text-red-700 hover:text-red-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(showModal || editCat) && (
        <CategoryModal
          cat={editCat}
          onClose={() => { setShowModal(false); setEditCat(undefined); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
