import { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import { Booking, Customer, Agent, Category } from '../../types';
import { Search, Upload, Download, Phone, MessageSquare, Filter, Plus, ChevronDown, AlertTriangle, CheckCircle, Clock, XCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green', overdue: 'badge-red', returned: 'badge-blue',
  extended: 'badge-yellow', cancelled: 'badge-gray', dispute: 'badge-red', legal: 'badge-red',
};
const RISK_COLORS: Record<string, string> = {
  low: 'badge-green', medium: 'badge-yellow', high: 'badge-red',
};

function RemarksModal({ booking, onClose, onSave }: {
  booking: Booking; onClose: () => void; onSave: (remark: string) => void;
}) {
  const [remark, setRemark] = useState(booking.remarks || '');
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg">
        <div className="p-4 border-b border-dark-800 flex items-center justify-between">
          <h3 className="font-semibold text-white">Update Remarks — {booking.booking_id}</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="label">Remarks / Notes</label>
            <textarea value={remark} onChange={e => setRemark(e.target.value)}
              className="input min-h-24 resize-none" placeholder="Add remarks about this booking..." />
          </div>
          {booking.remarks_history && booking.remarks_history.length > 0 && (
            <div>
              <label className="label">History</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {[...booking.remarks_history].reverse().map((r, i) => (
                  <div key={i} className="bg-dark-800/50 rounded-lg p-2.5">
                    <p className="text-sm text-dark-200">{r.text}</p>
                    <p className="text-xs text-dark-500 mt-1">{r.author} · {new Date(r.timestamp).toLocaleString('en-IN')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => { onSave(remark); onClose(); }} className="btn-primary flex-1">Save Remarks</button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InitiateCallModal({ booking, agents, categories, onClose, onCall }: {
  booking: Booking; agents: Agent[]; categories: Category[];
  onClose: () => void; onCall: (data: object) => void;
}) {
  const [agentId, setAgentId] = useState(agents[0]?.agent_id || '');
  const [categoryId, setCategoryId] = useState('');
  const [callType, setCallType] = useState('outbound');

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="p-4 border-b border-dark-800 flex items-center justify-between">
          <h3 className="font-semibold text-white">Initiate AI Call</h3>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="label">Booking</label>
            <div className="bg-dark-800/50 rounded-lg p-3 text-sm">
              <p className="font-medium text-white">{booking.booking_id}</p>
              <p className="text-dark-400">{booking.vehicle_model} · Due: {new Date(booking.due_date).toLocaleDateString('en-IN')}</p>
            </div>
          </div>
          <div>
            <label className="label">AI Agent</label>
            <select value={agentId} onChange={e => setAgentId(e.target.value)} className="input">
              {agents.map(a => <option key={a.agent_id} value={a.agent_id}>{a.name} ({a.specialization})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category / Script</label>
            <select value={categoryId} onChange={e => setCategoryId(e.target.value)} className="input">
              <option value="">-- Select Category --</option>
              {categories.filter(c => c.active).map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Call Type</label>
            <div className="flex gap-2">
              {['outbound', 'inbound'].map(t => (
                <button key={t} onClick={() => setCallType(t)}
                  className={`flex-1 py-2 rounded-lg border text-sm capitalize transition-colors ${callType === t ? 'bg-brand-600/20 border-brand-500 text-brand-300' : 'border-dark-700 text-dark-400 hover:text-dark-200'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { onCall({ booking_id: booking.booking_id, customer_id: booking.customer_id, agent_id: agentId, category_id: categoryId || null, call_type: callType }); onClose(); }}
              className="btn-primary flex-1 flex items-center justify-center gap-2">
              <Phone className="w-4 h-4" /> Start Call
            </button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filtered, setFiltered] = useState<Booking[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [remarksBooking, setRemarksBooking] = useState<Booking | null>(null);
  const [callBooking, setCallBooking] = useState<Booking | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [b, a, c] = await Promise.all([api.getBookings(), api.getAgents(), api.getCategories()]);
      setBookings(b as Booking[]);
      setFiltered(b as Booking[]);
      setAgents(a as Agent[]);
      setCategories(c as Category[]);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    let result = bookings;
    if (statusFilter !== 'all') result = result.filter(b => b.status === statusFilter);
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(b =>
        b.booking_id.toLowerCase().includes(s) ||
        b.vehicle_model.toLowerCase().includes(s) ||
        b.customer_id.toLowerCase().includes(s) ||
        b.vehicle_number.toLowerCase().includes(s)
      );
    }
    setFiltered(result);
  }, [search, statusFilter, bookings]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const res = await api.importBookings(e.target.files[0]) as { success: boolean; imported: number };
    if (res.success) { loadData(); alert(`Imported ${res.imported} bookings`); }
  };

  const handleSaveRemark = async (bookingId: string, remark: string) => {
    await api.updateBookingRemarks(bookingId, remark);
    loadData();
  };

  const handleInitiateCall = async (data: object) => {
    try {
      const res = await api.initiateCall(data) as { success: boolean; call: object };
      if (res.success) {
        navigate('/call-console');
      }
    } catch (e) { alert('Failed to initiate call'); }
  };

  const statuses = ['all', 'active', 'overdue', 'extended', 'returned', 'cancelled', 'dispute', 'legal'];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Bookings</h1>
          <p className="text-dark-400 text-sm">{filtered.length} of {bookings.length} bookings</p>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary flex items-center gap-2">
            <Upload className="w-4 h-4" /> Import JSON
          </button>
          <button onClick={() => api.exportBookings()} className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="input pl-9" placeholder="Search booking ID, vehicle, customer..." />
        </div>
        <div className="flex gap-1 bg-dark-900 border border-dark-800 rounded-lg p-1">
          {statuses.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded text-xs capitalize transition-colors ${statusFilter === s ? 'bg-brand-600/30 text-brand-300' : 'text-dark-400 hover:text-dark-200'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-dark-800">
              <tr>
                {['Booking ID', 'Vehicle', 'Status', 'Due Date', 'Amount Due', 'Risk', 'Remarks', 'Actions'].map(h => (
                  <th key={h} className="text-left table-header px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-dark-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-dark-500">No bookings found</td></tr>
              ) : filtered.map(b => (
                <tr key={b.booking_id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-brand-400">{b.booking_id}</div>
                    <div className="text-xs text-dark-500">{b.customer_id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{b.vehicle_model}</div>
                    <div className="text-xs text-dark-500 font-mono">{b.vehicle_number}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_COLORS[b.status] || 'badge-gray'}`}>{b.status}</span>
                  </td>
                  <td className="px-4 py-3 text-dark-300 text-xs">
                    {new Date(b.due_date).toLocaleDateString('en-IN')}
                    <br />{new Date(b.due_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">₹{b.total_due.toLocaleString()}</div>
                    {b.penalty_due > 0 && <div className="text-xs text-red-400">+₹{b.penalty_due} penalty</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${RISK_COLORS[b.risk_score] || 'badge-gray'}`}>{b.risk_score}</span>
                  </td>
                  <td className="px-4 py-3 max-w-32">
                    <p className="text-xs text-dark-400 truncate">{b.remarks || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setCallBooking(b)} className="btn-ghost p-1.5 text-brand-400" title="Initiate Call">
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setRemarksBooking(b)} className="btn-ghost p-1.5 text-blue-400" title="Remarks">
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {remarksBooking && (
        <RemarksModal
          booking={remarksBooking}
          onClose={() => setRemarksBooking(null)}
          onSave={(remark) => handleSaveRemark(remarksBooking.booking_id, remark)}
        />
      )}
      {callBooking && (
        <InitiateCallModal
          booking={callBooking}
          agents={agents}
          categories={categories}
          onClose={() => setCallBooking(null)}
          onCall={handleInitiateCall}
        />
      )}
    </div>
  );
}
