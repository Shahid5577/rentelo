const fs = require('fs-extra');
const path = require('path');
const XLSX = require('xlsx');

const DATA_DIR = path.join(__dirname, '../../data');

const paths = {
  customers: path.join(DATA_DIR, 'customers/customers.json'),
  bookings: path.join(DATA_DIR, 'bookings/bookings.json'),
  calls: path.join(DATA_DIR, 'calls/calls.json'),
  categories: path.join(DATA_DIR, 'scripts/categories.json'),
  agents: path.join(DATA_DIR, 'scripts/agents.json'),
  users: path.join(DATA_DIR, 'users.json'),
  recordings: path.join(DATA_DIR, 'recordings'),
  logs: path.join(DATA_DIR, 'logs'),
};

function readJSON(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    }
    return [];
  } catch (e) {
    console.error(`Error reading ${filePath}:`, e.message);
    return [];
  }
}

function writeJSON(filePath, data) {
  try {
    fs.ensureFileSync(filePath);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error(`Error writing ${filePath}:`, e.message);
    return false;
  }
}

// CUSTOMERS
const customers = {
  getAll: () => readJSON(paths.customers),
  getById: (id) => readJSON(paths.customers).find(c => c.customer_id === id),
  create: (customer) => {
    const all = readJSON(paths.customers);
    const newCustomer = { ...customer, created_at: new Date().toISOString() };
    all.push(newCustomer);
    writeJSON(paths.customers, all);
    return newCustomer;
  },
  update: (id, updates) => {
    const all = readJSON(paths.customers);
    const idx = all.findIndex(c => c.customer_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updated_at: new Date().toISOString() };
    writeJSON(paths.customers, all);
    return all[idx];
  },
  addNote: (id, note) => {
    const all = readJSON(paths.customers);
    const idx = all.findIndex(c => c.customer_id === id);
    if (idx === -1) return null;
    all[idx].notes = note;
    all[idx].updated_at = new Date().toISOString();
    writeJSON(paths.customers, all);
    return all[idx];
  },
  importFromJSON: (data) => {
    const existing = readJSON(paths.customers);
    const newOnes = data.filter(d => !existing.find(e => e.customer_id === d.customer_id));
    const merged = [...existing, ...newOnes];
    writeJSON(paths.customers, merged);
    return { imported: newOnes.length, total: merged.length };
  }
};

// BOOKINGS
const bookings = {
  getAll: () => readJSON(paths.bookings),
  getById: (id) => readJSON(paths.bookings).find(b => b.booking_id === id),
  getByCustomer: (customerId) => readJSON(paths.bookings).filter(b => b.customer_id === customerId),
  getByStatus: (status) => readJSON(paths.bookings).filter(b => b.status === status),
  getOverdue: (minHours = 0) => {
    const all = readJSON(paths.bookings);
    const now = new Date();
    return all.filter(b => {
      if (b.status !== 'overdue' && b.status !== 'active') return false;
      const due = new Date(b.due_date);
      const hoursOverdue = (now - due) / (1000 * 60 * 60);
      return hoursOverdue >= minHours;
    });
  },
  create: (booking) => {
    const all = readJSON(paths.bookings);
    const newBooking = { ...booking, call_history: [], created_at: new Date().toISOString() };
    all.push(newBooking);
    writeJSON(paths.bookings, all);
    return newBooking;
  },
  update: (id, updates) => {
    const all = readJSON(paths.bookings);
    const idx = all.findIndex(b => b.booking_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updated_at: new Date().toISOString() };
    writeJSON(paths.bookings, all);
    return all[idx];
  },
  addRemark: (id, remark, author = 'AI Agent') => {
    const all = readJSON(paths.bookings);
    const idx = all.findIndex(b => b.booking_id === id);
    if (idx === -1) return null;
    const remarkEntry = { text: remark, author, timestamp: new Date().toISOString() };
    if (!all[idx].remarks_history) all[idx].remarks_history = [];
    all[idx].remarks_history.push(remarkEntry);
    all[idx].remarks = remark;
    all[idx].updated_at = new Date().toISOString();
    writeJSON(paths.bookings, all);
    return all[idx];
  },
  addCallToHistory: (id, callId) => {
    const all = readJSON(paths.bookings);
    const idx = all.findIndex(b => b.booking_id === id);
    if (idx === -1) return null;
    if (!all[idx].call_history) all[idx].call_history = [];
    all[idx].call_history.push(callId);
    writeJSON(paths.bookings, all);
    return all[idx];
  },
  importFromJSON: (data) => {
    const existing = readJSON(paths.bookings);
    const newOnes = data.filter(d => !existing.find(e => e.booking_id === d.booking_id));
    const merged = [...existing, ...newOnes];
    writeJSON(paths.bookings, merged);
    return { imported: newOnes.length, total: merged.length };
  }
};

// CALLS
const { v4: uuidv4 } = require('uuid');

const calls = {
  getAll: () => readJSON(paths.calls),
  getById: (id) => readJSON(paths.calls).find(c => c.call_id === id),
  getByBooking: (bookingId) => readJSON(paths.calls).filter(c => c.booking_id === bookingId),
  getByAgent: (agentId) => readJSON(paths.calls).filter(c => c.agent_id === agentId),
  getRecent: (limit = 50) => {
    const all = readJSON(paths.calls);
    return all.sort((a, b) => new Date(b.started_at) - new Date(a.started_at)).slice(0, limit);
  },
  create: (callData) => {
    const all = readJSON(paths.calls);
    const newCall = {
      call_id: `CALL-${uuidv4().split('-')[0].toUpperCase()}`,
      ...callData,
      messages: [],
      started_at: new Date().toISOString(),
      status: 'initiated'
    };
    all.push(newCall);
    writeJSON(paths.calls, all);
    return newCall;
  },
  update: (id, updates) => {
    const all = readJSON(paths.calls);
    const idx = all.findIndex(c => c.call_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    writeJSON(paths.calls, all);
    return all[idx];
  },
  addMessage: (id, message) => {
    const all = readJSON(paths.calls);
    const idx = all.findIndex(c => c.call_id === id);
    if (idx === -1) return null;
    if (!all[idx].messages) all[idx].messages = [];
    all[idx].messages.push({ ...message, timestamp: new Date().toISOString() });
    writeJSON(paths.calls, all);
    return all[idx];
  },
  complete: (id, summary, disposition, sentiment) => {
    const all = readJSON(paths.calls);
    const idx = all.findIndex(c => c.call_id === id);
    if (idx === -1) return null;
    all[idx].status = 'completed';
    all[idx].ended_at = new Date().toISOString();
    all[idx].duration_seconds = Math.floor((new Date() - new Date(all[idx].started_at)) / 1000);
    all[idx].ai_summary = summary;
    all[idx].disposition = disposition || 'resolved';
    all[idx].sentiment_score = sentiment || 0.5;
    writeJSON(paths.calls, all);
    return all[idx];
  }
};

// CATEGORIES
const categories = {
  getAll: () => readJSON(paths.categories),
  getById: (id) => readJSON(paths.categories).find(c => c.category_id === id),
  getActive: () => readJSON(paths.categories).filter(c => c.active),
  create: (cat) => {
    const all = readJSON(paths.categories);
    const newCat = {
      ...cat,
      category_id: `CAT-${String(all.length + 1).padStart(3, '0')}`,
      created_at: new Date().toISOString()
    };
    all.push(newCat);
    writeJSON(paths.categories, all);
    return newCat;
  },
  update: (id, updates) => {
    const all = readJSON(paths.categories);
    const idx = all.findIndex(c => c.category_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updated_at: new Date().toISOString() };
    writeJSON(paths.categories, all);
    return all[idx];
  },
  delete: (id) => {
    const all = readJSON(paths.categories);
    const filtered = all.filter(c => c.category_id !== id);
    writeJSON(paths.categories, filtered);
    return filtered.length < all.length;
  }
};

// AGENTS
const agents = {
  getAll: () => readJSON(paths.agents),
  getById: (id) => readJSON(paths.agents).find(a => a.agent_id === id),
  getActive: () => readJSON(paths.agents).filter(a => a.active),
  create: (agent) => {
    const all = readJSON(paths.agents);
    const newAgent = {
      ...agent,
      agent_id: `AGENT-${String(all.length + 1).padStart(3, '0')}`,
      calls_handled: 0,
      success_rate: 0,
      created_at: new Date().toISOString()
    };
    all.push(newAgent);
    writeJSON(paths.agents, all);
    return newAgent;
  },
  update: (id, updates) => {
    const all = readJSON(paths.agents);
    const idx = all.findIndex(a => a.agent_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updated_at: new Date().toISOString() };
    writeJSON(paths.agents, all);
    return all[idx];
  },
  incrementStats: (id, success) => {
    const all = readJSON(paths.agents);
    const idx = all.findIndex(a => a.agent_id === id);
    if (idx === -1) return null;
    all[idx].calls_handled = (all[idx].calls_handled || 0) + 1;
    const total = all[idx].calls_handled;
    const prevSuccesses = Math.round((all[idx].success_rate || 0) * (total - 1));
    all[idx].success_rate = (prevSuccesses + (success ? 1 : 0)) / total;
    writeJSON(paths.agents, all);
    return all[idx];
  }
};

// USERS
const users = {
  getAll: () => readJSON(paths.users),
  getById: (id) => readJSON(paths.users).find(u => u.user_id === id),
  getByUsername: (username) => readJSON(paths.users).find(u => u.username === username),
  authenticate: (username, password) => {
    const all = readJSON(paths.users);
    return all.find(u => u.username === username && u.password === password && u.active) || null;
  },
  create: (user) => {
    const all = readJSON(paths.users);
    const newUser = {
      ...user,
      user_id: `USER-${String(all.length + 1).padStart(3, '0')}`,
      created_at: new Date().toISOString()
    };
    all.push(newUser);
    writeJSON(paths.users, all);
    return newUser;
  },
  update: (id, updates) => {
    const all = readJSON(paths.users);
    const idx = all.findIndex(u => u.user_id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    writeJSON(paths.users, all);
    return all[idx];
  },
  delete: (id) => {
    const all = readJSON(paths.users);
    const filtered = all.filter(u => u.user_id !== id);
    writeJSON(paths.users, filtered);
    return filtered.length < all.length;
  }
};

// ANALYTICS
const analytics = {
  getSummary: () => {
    const allCalls = readJSON(paths.calls);
    const allBookings = readJSON(paths.bookings);
    const allCustomers = readJSON(paths.customers);
    
    const completed = allCalls.filter(c => c.status === 'completed');
    const total = allCalls.length;
    const resolved = completed.filter(c => c.disposition === 'resolved').length;
    const escalated = completed.filter(c => c.disposition === 'escalated').length;
    
    const sentimentScores = completed.filter(c => c.sentiment_score).map(c => c.sentiment_score);
    const avgSentiment = sentimentScores.length > 0
      ? sentimentScores.reduce((a, b) => a + b, 0) / sentimentScores.length
      : 0;
    
    return {
      total_calls: total,
      completed_calls: completed.length,
      active_calls: allCalls.filter(c => c.status === 'active' || c.status === 'initiated').length,
      resolution_rate: total > 0 ? resolved / total : 0,
      escalation_rate: total > 0 ? escalated / total : 0,
      avg_sentiment: avgSentiment,
      total_bookings: allBookings.length,
      active_bookings: allBookings.filter(b => b.status === 'active').length,
      overdue_bookings: allBookings.filter(b => b.status === 'overdue').length,
      returned_bookings: allBookings.filter(b => b.status === 'returned').length,
      total_customers: allCustomers.length,
      outbound_calls: allCalls.filter(c => c.call_type === 'outbound').length,
      inbound_calls: allCalls.filter(c => c.call_type === 'inbound').length,
    };
  }
};

// RECORDINGS - save compressed transcript
const recordings = {
  save: (callId, content) => {
    const dir = paths.recordings;
    fs.ensureDirSync(dir);
    const filePath = path.join(dir, `${callId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
    return filePath;
  },
  get: (callId) => {
    const filePath = path.join(paths.recordings, `${callId}.json`);
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
    return null;
  }
};

// EXPORT
const exportData = {
  toXLSX: (data, sheetName = 'Data') => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }
};

module.exports = { customers, bookings, calls, categories, agents, users, analytics, recordings, exportData, readJSON, writeJSON };
