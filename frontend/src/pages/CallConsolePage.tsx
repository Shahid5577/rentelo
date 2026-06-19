import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, wsManager } from '../services/api';
import { Booking, Customer, Agent, Category } from '../types';
import {
  Phone, PhoneOff, Volume2, VolumeX,
  ArrowLeft, Send, Bot, User, PhoneIncoming, PhoneOutgoing,
  Sparkles, X, ChevronDown, ChevronUp
} from 'lucide-react';

interface Message { role: 'user' | 'assistant'; content: string; timestamp: string; }
interface ActiveCall {
  call_id: string; status: string;
  agent: { name: string; voice_type: string; avatar_color?: string };
  opening_text?: string;
}

const VOICE_MAP: Record<string, { name: string[]; pitch: number; rate: number }> = {
  nova:    { name: ['Google UK English Female', 'Microsoft Zira', 'Female', 'Samantha'], pitch: 1.1, rate: 0.95 },
  shimmer: { name: ['Google UK English Female', 'Microsoft Hazel', 'Moira'], pitch: 1.0, rate: 0.90 },
  alloy:   { name: ['Google US English', 'Microsoft David', 'Alex'], pitch: 1.05, rate: 1.0 },
  echo:    { name: ['Google UK English Male', 'Microsoft George', 'Daniel'], pitch: 0.9, rate: 0.92 },
  fable:   { name: ['Google UK English Female', 'Karen', 'Tessa'], pitch: 1.15, rate: 0.93 },
  onyx:    { name: ['Microsoft David', 'Google UK English Male', 'Daniel'], pitch: 0.85, rate: 0.90 },
};

function speakText(text: string, voiceType = 'nova', enabled = true): void {
  if (!enabled || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const cfg = VOICE_MAP[voiceType] || VOICE_MAP.nova;
  utterance.pitch = cfg.pitch;
  utterance.rate = cfg.rate;
  utterance.volume = 1;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    let matched: SpeechSynthesisVoice | undefined;
    for (const name of cfg.name) {
      matched = voices.find(v => v.name.toLowerCase().includes(name.toLowerCase()));
      if (matched) break;
    }
    if (!matched) {
      matched = voices.find(v => v.name.toLowerCase().includes('female')) ||
                voices.find(v => v.lang.startsWith('en')) || voices[0];
    }
    if (matched) utterance.voice = matched;
  }
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() { window.speechSynthesis?.cancel(); }

function normalizePhone(phone: string) {
  let p = phone.replace(/\D/g, '');
  if (p.length === 10) p = '91' + p;
  return p;
}

function WaveAnimation({ active }: { active: boolean }) {
  return (
    <div className={`flex items-center gap-0.5 h-6 ${active ? '' : 'opacity-30'}`}>
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className={`w-1 bg-brand-600 rounded-full transition-all ${active ? 'wave-bar' : ''}`}
          style={{ height: active ? undefined : '4px', animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  );
}

export default function CallConsolePage() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [callType, setCallType] = useState<'outbound' | 'inbound'>('outbound');
  const [customPhone, setCustomPhone] = useState('7095931891');
  const [sentiment, setSentiment] = useState<{ score: number; level: string } | null>(null);
  const [realCallLoading, setRealCallLoading] = useState(false);
  const [callNotice, setCallNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showSetup, setShowSetup] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  useEffect(() => { loadData(); setupWS(); return () => { wsManager.disconnect(); stopSpeaking(); }; }, []);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const loadData = async () => {
    try {
      const [b, c, a, cat] = await Promise.all([
        api.getBookings(), api.getCustomers(), api.getAgents(), api.getCategories()
      ]);
      setBookings(b as Booking[]);
      setCustomers(c as Customer[]);
      const activeAgents = (a as Agent[]).filter(a => a.active);
      setAgents(activeAgents);
      setCategories((cat as Category[]).filter(c => c.active));
      if (activeAgents.length > 0) setSelectedAgentId(activeAgents[0].agent_id);
    } catch {}
  };

  const setupWS = () => {
    wsManager.connect(() => {});

    wsManager.on('call_started', (data: object) => {
      const d = data as ActiveCall & { opening_text: string };
      setActiveCall(d);
      setShowSetup(false);
      const text = d.opening_text || 'Hello, how can I help you today?';
      addMessage('assistant', text);
      if (audioEnabled) {
        setIsSpeaking(true);
        speakText(text, d.agent?.voice_type || 'nova', audioEnabled);
        setTimeout(() => setIsSpeaking(false), text.length * 60);
      }
    });

    wsManager.on('ai_response', (data: object) => {
      const d = data as { response_text: string; sentiment: { score: number; level: string } };
      setIsProcessing(false);
      addMessage('assistant', d.response_text);
      if (audioEnabled) {
        const agentVoice = agents.find(a => a.agent_id === selectedAgentId)?.voice_type || 'nova';
        setIsSpeaking(true);
        speakText(d.response_text, agentVoice, audioEnabled);
        setTimeout(() => setIsSpeaking(false), d.response_text.length * 60);
      }
      if (d.sentiment) setSentiment(d.sentiment);
    });

    wsManager.on('call_ending', () => { setTimeout(() => endCallCleanup(), 2000); });
    wsManager.on('call_ended', () => { endCallCleanup(); });
    wsManager.on('error', () => { setIsProcessing(false); });
  };

  const addMessage = (role: 'user' | 'assistant', content: string) => {
    setMessages(prev => [...prev, { role, content, timestamp: new Date().toISOString() }]);
  };

  const handleRealCall = async () => {
    const phone = normalizePhone(customPhone || selectedCustomer?.phone || '');
    if (!phone || phone.length < 10) {
      setCallNotice({ type: 'error', text: 'Enter a valid 10-digit phone number' });
      return;
    }
    if (!selectedAgentId) {
      setCallNotice({ type: 'error', text: 'Please select an AI Agent' });
      return;
    }
    setRealCallLoading(true);
    setCallNotice(null);
    try {
      const res = await fetch('/api/calls/make-real', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: selectedBookingId || null,
          customer_id: selectedCustomer?.customer_id || null,
          agent_id: selectedAgentId,
          category_id: selectedCategoryId || null,
          phone_number: phone,
        })
      });
      const data = await res.json();
      if (data.success) {
        setCallNotice({ type: 'success', text: `Calling ${phone}… Your phone will ring via Ozonetel.` });
        setShowSetup(false);
      } else {
        setCallNotice({ type: 'error', text: data.error || 'Failed to initiate call' });
      }
    } catch {
      setCallNotice({ type: 'error', text: 'Failed to connect to server' });
    } finally {
      setRealCallLoading(false);
    }
  };

  const handleStartCall = () => {
    if (!selectedAgentId) { setCallNotice({ type: 'error', text: 'Please select an AI Agent' }); return; }
    const booking = bookings.find(b => b.booking_id === selectedBookingId);
    const customer = booking ? customers.find(c => c.customer_id === booking.customer_id) : null;
    setMessages([]);
    setSentiment(null);
    setCallNotice(null);
    setShowSetup(false);
    stopSpeaking();
    wsManager.initiateCall({
      booking_id: selectedBookingId || null,
      customer_id: customer?.customer_id || null,
      agent_id: selectedAgentId,
      category_id: selectedCategoryId || null,
      call_type: callType,
      phone_number: customPhone || customer?.phone || 'N/A',
    });
  };

  const handleSendMessage = () => {
    if (!inputText.trim() || !activeCall || isProcessing) return;
    const text = inputText.trim();
    setInputText('');
    setIsProcessing(true);
    addMessage('user', text);
    wsManager.sendMessage(text);
  };

  const handleEndCall = () => { wsManager.endCall('completed'); stopSpeaking(); endCallCleanup(); };
  const endCallCleanup = () => { setActiveCall(null); setSentiment(null); setIsProcessing(false); setIsSpeaking(false); setShowSetup(true); };

  const toggleAudio = () => { setAudioEnabled(prev => { if (prev) stopSpeaking(); return !prev; }); };

  const selectedBooking = bookings.find(b => b.booking_id === selectedBookingId);
  const selectedCustomer = selectedBooking ? customers.find(c => c.customer_id === selectedBooking.customer_id) : null;
  const selectedAgent = agents.find(a => a.agent_id === selectedAgentId);

  const sentimentColor = !sentiment ? 'text-slate-600'
    : sentiment.score > 0.6 ? 'text-emerald-700'
    : sentiment.score > 0.4 ? 'text-amber-700' : 'text-red-700';

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
      {/* Top bar — full width controls */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2.5 rounded-xl border border-slate-200 bg-slate-50">
            <ArrowLeft className="w-5 h-5 text-slate-800" />
          </button>
          <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl flex items-center justify-center shadow-md">
            <Phone className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">Call Console</h1>
            <p className="text-xs text-slate-600 font-medium">Full screen · Ozonetel + AI</p>
          </div>

          {activeCall && (
            <div className="hidden md:flex items-center gap-3 ml-2">
              <WaveAnimation active={isProcessing || isSpeaking} />
              <span className="text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                Live — {activeCall.agent.name}
              </span>
              {sentiment && <span className={`text-sm font-semibold ${sentimentColor}`}>Sentiment {Math.round(sentiment.score * 100)}%</span>}
            </div>
          )}

          <button onClick={() => setShowSetup(s => !s)} className="ml-auto btn-secondary flex items-center gap-1.5 text-sm">
            {showSetup ? <ChevronUp className="w-4 h-4 text-slate-700" /> : <ChevronDown className="w-4 h-4 text-slate-700" />}
            <span className="text-slate-800 font-semibold">{showSetup ? 'Hide Setup' : 'Show Setup'}</span>
          </button>
        </div>

        {/* Collapsible setup strip — horizontal, no sidebar */}
        {showSetup && (
          <div className="px-4 pb-4 border-t border-slate-100 bg-slate-50">
            {callNotice && (
              <div className={`mt-3 rounded-xl px-3 py-2 text-sm font-medium flex items-center gap-2 ${
                callNotice.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-red-50 border border-red-200 text-red-800'
              }`}>
                <span className="flex-1">{callNotice.text}</span>
                <button onClick={() => setCallNotice(null)}><X className="w-4 h-4" /></button>
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              <div>
                <label className="label text-xs">AI Agent</label>
                <select value={selectedAgentId} onChange={e => setSelectedAgentId(e.target.value)} disabled={!!activeCall} className="input text-sm">
                  <option value="">Select agent</option>
                  {agents.map(a => <option key={a.agent_id} value={a.agent_id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label text-xs">Phone Number</label>
                <input value={customPhone} onChange={e => setCustomPhone(e.target.value)} disabled={!!activeCall}
                  className="input font-mono text-sm font-semibold text-slate-900" placeholder="7095931891" />
              </div>
              <div>
                <label className="label text-xs">Category</label>
                <select value={selectedCategoryId} onChange={e => setSelectedCategoryId(e.target.value)} disabled={!!activeCall} className="input text-sm">
                  <option value="">Free conversation</option>
                  {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label text-xs">Booking</label>
                <select value={selectedBookingId} onChange={e => setSelectedBookingId(e.target.value)} disabled={!!activeCall} className="input text-sm">
                  <option value="">No booking</option>
                  {bookings.filter(b => ['active', 'overdue', 'extended'].includes(b.status)).map(b => (
                    <option key={b.booking_id} value={b.booking_id}>{b.booking_id}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label text-xs">Call Type</label>
                <div className="tab-bar">
                  {([['outbound', PhoneOutgoing], ['inbound', PhoneIncoming]] as const).map(([t, Icon]) => (
                    <button key={t} onClick={() => setCallType(t)} disabled={!!activeCall}
                      className={`flex-1 flex items-center justify-center gap-1 ${callType === t ? 'tab-btn-active' : 'tab-btn'}`}>
                      <Icon className="w-3.5 h-3.5" />{t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-end gap-2">
                {!activeCall ? (
                  <>
                    <button onClick={handleStartCall} className="flex-1 btn-secondary py-2.5 text-sm font-semibold text-slate-800">
                      <Phone className="w-4 h-4 inline mr-1 text-emerald-700" />Browser
                    </button>
                    <button onClick={handleRealCall} disabled={realCallLoading}
                      className="flex-1 btn-primary py-2.5 text-sm font-bold">
                      <PhoneOutgoing className="w-4 h-4 inline mr-1" />
                      {realCallLoading ? 'Calling…' : 'Ozonetel'}
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={handleEndCall} className="flex-1 btn-danger py-2.5 text-sm"><PhoneOff className="w-4 h-4 inline mr-1" />End</button>
                    <button onClick={toggleAudio} className="btn-secondary py-2.5 px-3 text-slate-700">
                      {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </>
                )}
              </div>
            </div>

            {selectedAgent && (
              <p className="mt-2 text-xs text-slate-600">
                <Sparkles className="w-3.5 h-3.5 inline text-brand-600 mr-1" />
                Agent: <strong className="text-slate-900">{selectedAgent.name}</strong>
                {selectedCustomer && <> · Customer: <strong className="text-slate-900">{selectedCustomer.name}</strong></>}
              </p>
            )}
          </div>
        )}
      </header>

      {/* Full-width main area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-50 min-h-0">
        {!activeCall && messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center max-w-lg">
              <div className="w-28 h-28 bg-white border-2 border-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Bot className="w-14 h-14 text-brand-600" />
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-3">Ready to Call</h2>
              <p className="text-slate-700 text-base leading-relaxed">
                Configure agent and phone above, then tap <strong className="text-slate-900">Ozonetel</strong> for a real call or <strong className="text-slate-900">Browser</strong> for a demo chat.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-5 py-2.5 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Groq LLaMA 3 + Ozonetel
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-4xl mx-auto w-full">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === 'assistant' ? '' : 'flex-row-reverse'}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${
                    msg.role === 'assistant' ? 'bg-brand-100 border border-brand-200' : 'bg-slate-200 border border-slate-300'
                  }`}>
                    {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-brand-700" /> : <User className="w-4 h-4 text-slate-800" />}
                  </div>
                  <div className={`max-w-xl ${msg.role !== 'assistant' ? 'items-end flex flex-col' : ''}`}>
                    <div className={`text-xs mb-1 font-semibold ${msg.role === 'assistant' ? 'text-brand-700' : 'text-slate-600'}`}>
                      {msg.role === 'assistant' ? (selectedAgent?.name || 'AI') : 'Customer'}
                      <span className="ml-2 font-normal">{new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      msg.role === 'assistant' ? 'bg-white text-slate-900 border border-slate-200' : 'bg-brand-600 text-white'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}
              {isProcessing && (
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-brand-100 border border-brand-200 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-brand-700" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
                    <div className="flex gap-1">{[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-brand-600 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}</div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {activeCall && (
              <div className="p-4 border-t border-slate-200 bg-white flex-shrink-0 shadow-sm">
                <div className="flex gap-3 max-w-4xl mx-auto">
                  <textarea value={inputText} onChange={e => setInputText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                    placeholder="Type what the customer says..." className="input resize-none flex-1" rows={2} disabled={isProcessing} />
                  <button onClick={handleSendMessage} disabled={isProcessing || !inputText.trim()} className="btn-primary p-3.5 rounded-xl">
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
