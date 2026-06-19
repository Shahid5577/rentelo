import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Booking } from '../../types';
import { Search, MessageSquare, X, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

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
            <label className="label">Your Remarks</label>
            <textarea value={remark} onChange={e => setRemark(e.target.value)}
              className="input min-h-24 resize-none" placeholder="Add monitoring remarks..." />
          </div>
          {booking.remarks_history && booking.remarks_history.length > 0 && (
            <div>
              <label className="label">Previous Remarks</label>
              <div className="space-y-2 max-h-36 overflow-y-auto">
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
            <button onClick={() => { onSave(remark); onClose(); }} className="btn-primary flex-1">Save</button>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green', overdue: 'badge-red', returned: 'badge-blue',
  extended: 'badge-yellow', cancelled: 'badge-gray', dispute: 'badge-red', legal: 'badge-red',
};

export default function MonitorBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filtered, setFiltered] = useState<Booking[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [remarksBooking, setRemarksBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await api.getBookings();
      setBookings(data as Booking[]);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => {
    let result = bookings;
    if (statusFilter !== 'all') result = result.filter(b => b.status === statusFilter);
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(b =>
        b.booking_id.toLowerCase().includes(s) ||
        b.vehicle_model.toLowerCase().includes(s) ||
        b.customer_id.toLowerCase().includes(s)
      );
    }
    setFiltered(result);
  }, [search, statusFilter, bookings]);

  const handleSaveRemark = async (bookingId: string, remark: string) => {
    await api.updateBookingRemarks(bookingId, remark, 'Monitoring Agent');
    loadData();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Bookings Monitor</h1>
          <p className="text-dark-400 text-sm">{filtered.length} bookings</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="input pl-9" placeholder="Search..." />
        </div>
        <div className="flex gap-1 bg-dark-900 border border-dark-800 rounded-lg p-1">
          {['all', 'active', 'overdue', 'returned'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded text-xs capitalize transition-colors ${statusFilter === s ? 'bg-brand-600/30 text-brand-300' : 'text-dark-400 hover:text-dark-200'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {loading ? <p className="text-dark-500 text-sm">Loading...</p> :
         filtered.map(b => (
          <div key={b.booking_id} className="card p-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-sm text-brand-400">{b.booking_id}</span>
                <span className={`badge ${STATUS_COLORS[b.status] || 'badge-gray'}`}>{b.status}</span>
                <span className={`badge ${b.risk_score === 'high' ? 'badge-red' : b.risk_score === 'medium' ? 'badge-yellow' : 'badge-green'}`}>{b.risk_score} risk</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-dark-300">
                <span>{b.vehicle_model}</span>
                <span className="text-dark-600">·</span>
                <span className="font-mono text-xs">{b.vehicle_number}</span>
                <span className="text-dark-600">·</span>
                <span>Due: {new Date(b.due_date).toLocaleDateString('en-IN')}</span>
              </div>
              {b.remarks && (
                <p className="text-xs text-dark-500 mt-1 italic">"{b.remarks}"</p>
              )}
            </div>

            <div className="text-right flex-shrink-0">
              <p className="font-bold text-white">₹{b.total_due.toLocaleString()}</p>
              {b.penalty_due > 0 && <p className="text-xs text-red-400">+₹{b.penalty_due} penalty</p>}
            </div>

            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => setRemarksBooking(b)} className="btn-ghost p-1.5 text-blue-400" title="Add Remarks">
                <MessageSquare className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/call-console')} className="btn-ghost p-1.5 text-brand-400" title="Call Console">
                <Phone className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {remarksBooking && (
        <RemarksModal
          booking={remarksBooking}
          onClose={() => setRemarksBooking(null)}
          onSave={(remark) => handleSaveRemark(remarksBooking.booking_id, remark)}
        />
      )}
    </div>
  );
}
