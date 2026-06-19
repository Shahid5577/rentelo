const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  // Health
  health: () => request('/health'),

  // Customers
  getCustomers: () => request('/customers'),
  getCustomer: (id: string) => request(`/customers/${id}`),
  createCustomer: (data: object) => request('/customers', { method: 'POST', body: JSON.stringify(data) }),
  updateCustomer: (id: string, data: object) => request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateCustomerNotes: (id: string, notes: string) => request(`/customers/${id}/notes`, { method: 'PUT', body: JSON.stringify({ notes }) }),
  importCustomers: (file: File) => {
    const fd = new FormData(); fd.append('file', file);
    return fetch(`${BASE}/customers/import`, { method: 'POST', body: fd }).then(r => r.json());
  },

  // Bookings
  getBookings: (params?: { status?: string; customer_id?: string }) => {
    const q = params ? '?' + new URLSearchParams(params as Record<string,string>).toString() : '';
    return request(`/bookings${q}`);
  },
  getBooking: (id: string) => request(`/bookings/${id}`),
  createBooking: (data: object) => request('/bookings', { method: 'POST', body: JSON.stringify(data) }),
  updateBooking: (id: string, data: object) => request(`/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateBookingRemarks: (id: string, remark: string, author?: string) =>
    request(`/bookings/${id}/remarks`, { method: 'PUT', body: JSON.stringify({ remark, author }) }),
  getOverdueBookings: (minHours?: number) => request(`/bookings/overdue${minHours ? `?min_hours=${minHours}` : ''}`),
  importBookings: (file: File) => {
    const fd = new FormData(); fd.append('file', file);
    return fetch(`${BASE}/bookings/import`, { method: 'POST', body: fd }).then(r => r.json());
  },

  // Calls
  getCalls: (params?: { booking_id?: string; agent_id?: string; recent?: string }) => {
    const q = params ? '?' + new URLSearchParams(params as Record<string,string>).toString() : '';
    return request(`/calls${q}`);
  },
  getCall: (id: string) => request(`/calls/${id}`),
  getCallRecording: (id: string) => request(`/calls/${id}/recording`),
  initiateCall: (data: object) => request('/calls/initiate', { method: 'POST', body: JSON.stringify(data) }),
  endCall: (id: string, disposition: string) =>
    request(`/calls/${id}/end`, { method: 'POST', body: JSON.stringify({ disposition }) }),

  // Agents
  getAgents: () => request('/agents'),
  getAgent: (id: string) => request(`/agents/${id}`),
  createAgent: (data: object) => request('/agents', { method: 'POST', body: JSON.stringify(data) }),
  updateAgent: (id: string, data: object) => request(`/agents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Categories
  getCategories: () => request('/categories'),
  getCategory: (id: string) => request(`/categories/${id}`),
  createCategory: (data: object) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: string, data: object) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: string) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Users
  getUsers: () => request('/users'),
  createUser: (data: object) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: object) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id: string) => request(`/users/${id}`, { method: 'DELETE' }),

  // Analytics
  getAnalytics: () => request('/analytics'),
  getCallsTimeline: () => request('/analytics/calls-timeline'),

  // TTS
  textToSpeech: async (text: string, voice: string = 'nova') => {
    const res = await fetch(`${BASE}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice })
    });
    if (!res.ok) return null;
    return res.arrayBuffer();
  },

  // Export
  exportBookings: () => window.open(`${BASE}/export/bookings`, '_blank'),
  exportCustomers: () => window.open(`${BASE}/export/customers`, '_blank'),
  exportCalls: () => window.open(`${BASE}/export/calls`, '_blank'),
};

// WebSocket manager
export class WSManager {
  private ws: WebSocket | null = null;
  private listeners: Map<string, ((data: object) => void)[]> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  connect(onConnect?: () => void) {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const host = window.location.hostname;
    const port = import.meta.env.DEV ? '5000' : window.location.port;
    const url = `${proto}://${host}:${port}/ws`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('WS connected');
      onConnect?.();
      if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    };

    this.ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        const handlers = this.listeners.get(data.type) || [];
        handlers.forEach(h => h(data));
        const allHandlers = this.listeners.get('*') || [];
        allHandlers.forEach(h => h(data));
      } catch {}
    };

    this.ws.onclose = () => {
      console.log('WS disconnected, reconnecting in 3s...');
      this.reconnectTimer = setTimeout(() => this.connect(onConnect), 3000);
    };

    this.ws.onerror = () => this.ws?.close();
  }

  send(data: object) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  on(type: string, handler: (data: object) => void) {
    const handlers = this.listeners.get(type) || [];
    handlers.push(handler);
    this.listeners.set(type, handlers);
    return () => {
      const h = this.listeners.get(type) || [];
      this.listeners.set(type, h.filter(fn => fn !== handler));
    };
  }

  off(type: string, handler: (data: object) => void) {
    const handlers = this.listeners.get(type) || [];
    this.listeners.set(type, handlers.filter(fn => fn !== handler));
  }

  registerMonitor() {
    this.send({ type: 'register_monitor' });
  }

  initiateCall(data: object) {
    this.send({ type: 'initiate_call', ...data });
  }

  sendMessage(text: string) {
    this.send({ type: 'customer_message', text });
  }

  endCall(disposition = 'completed') {
    this.send({ type: 'end_call', disposition });
  }

  disconnect() {
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    this.ws?.close();
  }
}

export const wsManager = new WSManager();
