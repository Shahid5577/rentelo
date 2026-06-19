export interface Customer {
  customer_id: string;
  name: string;
  phone: string;
  email?: string;
  preferred_language: string;
  dl_verified: boolean;
  dl_expiry?: string;
  aadhaar_verified: boolean;
  kyc_status: 'verified' | 'pending' | 'failed' | 'expired';
  blacklisted: boolean;
  previous_bookings: number;
  completed_bookings: number;
  payment_default_count: number;
  on_time_payment_rate: number;
  loyalty_tier: 'silver' | 'gold' | 'platinum';
  notes: string;
  created_at: string;
  updated_at?: string;
}

export interface Booking {
  booking_id: string;
  customer_id: string;
  vehicle_id: string;
  vehicle_model: string;
  vehicle_number: string;
  status: 'active' | 'overdue' | 'returned' | 'extended' | 'cancelled' | 'dispute' | 'legal';
  pickup_date: string;
  due_date: string;
  extension_count: number;
  max_extensions_allowed: number;
  payment_due: number;
  penalty_due: number;
  total_due: number;
  pickup_hub: string;
  drop_hub?: string;
  vehicle_gps?: { lat: number; lng: number; last_updated: string };
  kyc_verified: boolean;
  dl_verified: boolean;
  risk_score: 'low' | 'medium' | 'high';
  remarks: string;
  remarks_history?: { text: string; author: string; timestamp: string }[];
  call_history: string[];
  created_at: string;
  updated_at?: string;
}

export interface Call {
  call_id: string;
  booking_id?: string;
  customer_id?: string;
  agent_id: string;
  category_id?: string;
  call_type: 'inbound' | 'outbound';
  phone_number: string;
  customer_name: string;
  status: 'initiated' | 'active' | 'completed' | 'failed' | 'auto_scheduled';
  disposition?: 'resolved' | 'escalated' | 'pending' | 'transferred' | 'no_answer' | 'completed';
  messages: { role: 'user' | 'assistant'; content: string; timestamp: string }[];
  ai_summary?: string;
  sentiment_score?: number;
  sentiment_level?: string;
  duration_seconds?: number;
  started_at: string;
  ended_at?: string;
}

export interface Agent {
  agent_id: string;
  name: string;
  gender: 'male' | 'female';
  voice_type: string;
  voice_description: string;
  language: string;
  personality: string;
  specialization: 'inbound' | 'outbound' | 'both';
  campaign_types: string[];
  active: boolean;
  calls_handled: number;
  success_rate: number;
  avatar_color: string;
  system_prompt: string;
  created_at: string;
}

export interface Category {
  category_id: string;
  name: string;
  type: 'inbound' | 'outbound';
  trigger: 'before_pickup' | 'before_drop' | 'after_drop' | 'after_pickup' | null;
  offset_hours: number;
  priority: number;
  description: string;
  script: string;
  ivr_options: Record<string, { label: string; action: string }>;
  active: boolean;
  created_at: string;
}

export interface User {
  user_id: string;
  username: string;
  role: 'admin' | 'monitoring';
  name: string;
  email: string;
  active: boolean;
  permissions: string[];
  agent_access?: string[];
  created_at: string;
}

export interface Analytics {
  total_calls: number;
  completed_calls: number;
  active_calls: number;
  resolution_rate: number;
  escalation_rate: number;
  avg_sentiment: number;
  total_bookings: number;
  active_bookings: number;
  overdue_bookings: number;
  returned_bookings: number;
  total_customers: number;
  outbound_calls: number;
  inbound_calls: number;
}

export interface WSMessage {
  type: string;
  [key: string]: unknown;
}
