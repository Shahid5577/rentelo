import { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import { Customer } from '../../types';
import { Search, Upload, Download, MessageSquare, X, Plus } from 'lucide-react';

function NotesModal({ customer, onClose, onSave }: {
  customer: Customer; onClose: () => void; onSave: (notes: string) => void;
}) {
  const [notes, setNotes] = useState(customer.notes || '');
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Notes — {customer.name}</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <textarea value={notes} onChange={e => setNotes(e.target.value)}
            className="input min-h-32 resize-none" placeholder="Add notes about this customer..." />
          <div className="flex gap-2">
            <button onClick={() => { onSave(notes); onClose(); }} className="btn-primary flex-1">Save Notes</button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddCustomerModal({ onClose, onSave }: { onClose: () => void; onSave: (data: object) => void }) {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', preferred_language: 'en',
    kyc_status: 'pending', blacklisted: false, previous_bookings: 0,
    completed_bookings: 0, payment_default_count: 0, on_time_payment_rate: 1,
    loyalty_tier: 'silver', notes: '', dl_verified: false, aadhaar_verified: false,
  });

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-900">Add Customer</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          {[
            { key: 'name', label: 'Full Name', type: 'text', placeholder: 'Arjun Sharma' },
            { key: 'phone', label: 'Phone', type: 'text', placeholder: '+91-9876543210' },
            { key: 'email', label: 'Email', type: 'email', placeholder: 'arjun@email.com' },
          ].map(f => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <input type={f.type} value={(form as Record<string,unknown>)[f.key] as string}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                className="input" placeholder={f.placeholder} />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Language</label>
              <select value={form.preferred_language} onChange={e => setForm(p => ({ ...p, preferred_language: e.target.value }))} className="input">
                {['en', 'hi', 'kn', 'te', 'ta'].map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Loyalty Tier</label>
              <select value={form.loyalty_tier} onChange={e => setForm(p => ({ ...p, loyalty_tier: e.target.value }))} className="input">
                {['silver', 'gold', 'platinum'].map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.dl_verified} onChange={e => setForm(p => ({ ...p, dl_verified: e.target.checked }))}
                className="w-4 h-4 rounded" />
              <span className="text-sm text-slate-700">DL Verified</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.aadhaar_verified} onChange={e => setForm(p => ({ ...p, aadhaar_verified: e.target.checked }))}
                className="w-4 h-4 rounded" />
              <span className="text-sm text-slate-700">Aadhaar Verified</span>
            </label>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => { onSave(form); onClose(); }} className="btn-primary flex-1">Add Customer</button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const TIER_COLORS: Record<string, string> = {
  silver: 'badge-gray', gold: 'badge-yellow', platinum: 'badge-blue',
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filtered, setFiltered] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notesCustomer, setNotesCustomer] = useState<Customer | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data as Customer[]);
      setFiltered(data as Customer[]);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => {
    if (!search) { setFiltered(customers); return; }
    const s = search.toLowerCase();
    setFiltered(customers.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.phone.includes(s) ||
      c.customer_id.includes(s) ||
      c.email?.toLowerCase().includes(s)
    ));
  }, [search, customers]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const res = await api.importCustomers(e.target.files[0]) as { success: boolean; imported: number };
    if (res.success) { loadData(); alert(`Imported ${res.imported} customers`); }
  };

  const handleSaveNotes = async (customerId: string, notes: string) => {
    await api.updateCustomerNotes(customerId, notes);
    loadData();
  };

  const handleAddCustomer = async (data: object) => {
    const all = await api.getCustomers() as Customer[];
    const newId = `CUST-${String(all.length + 1).padStart(4, '0')}`;
    await api.createCustomer({ ...data, customer_id: newId });
    loadData();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-slate-600 text-sm">{filtered.length} customers</p>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary flex items-center gap-2">
            <Upload className="w-4 h-4" /> Import JSON
          </button>
          <button onClick={() => api.exportCustomers()} className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          className="input pl-9 max-w-sm" placeholder="Search name, phone, ID..." />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                {['ID', 'Name', 'Phone', 'KYC', 'Tier', 'Payment Rate', 'Bookings', 'Notes', 'Actions'].map(h => (
                  <th key={h} className="text-left table-header px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-600">Loading...</td></tr>
              ) : filtered.map(c => (
                <tr key={c.customer_id} className="border-b border-slate-200/50 hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-brand-700">{c.customer_id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-600">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{c.phone}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${c.kyc_status === 'verified' ? 'badge-green' : c.kyc_status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                      {c.kyc_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${TIER_COLORS[c.loyalty_tier] || 'badge-gray'} capitalize`}>{c.loyalty_tier}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-200 rounded-full h-1.5 w-16">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${c.on_time_payment_rate * 100}%` }} />
                      </div>
                      <span className="text-xs text-slate-600">{Math.round(c.on_time_payment_rate * 100)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-slate-900 font-medium">{c.previous_bookings}</span>
                    <span className="text-slate-600 text-xs"> / {c.completed_bookings} done</span>
                  </td>
                  <td className="px-4 py-3 max-w-32">
                    <p className="text-xs text-slate-600 truncate">{c.notes || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setNotesCustomer(c)} className="btn-ghost p-1.5 text-blue-700" title="Add Notes">
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {notesCustomer && (
        <NotesModal customer={notesCustomer} onClose={() => setNotesCustomer(null)}
          onSave={(notes) => handleSaveNotes(notesCustomer.customer_id, notes)} />
      )}
      {showAdd && <AddCustomerModal onClose={() => setShowAdd(false)} onSave={handleAddCustomer} />}
    </div>
  );
}
