const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const { customers, bookings, calls, categories, agents, users, analytics, recordings, exportData } = require('../services/dataService');
const { generateCallSummary, textToSpeech } = require('../services/aiService');
const { broadcastToMonitors } = require('../services/wsService');

const upload = multer({ 
  dest: path.join(__dirname, '../../data/uploads/'),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ===================== AUTH =====================
router.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.authenticate(username, password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const { password: _, ...safeUser } = user;
  res.json({ success: true, user: safeUser, token: Buffer.from(`${user.user_id}:${Date.now()}`).toString('base64') });
});

// ===================== CUSTOMERS =====================
router.get('/customers', (req, res) => {
  const all = customers.getAll();
  res.json(all);
});

router.get('/customers/:id', (req, res) => {
  const c = customers.getById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Customer not found' });
  res.json(c);
});

router.post('/customers', (req, res) => {
  const c = customers.create({
    customer_id: `CUST-${String(customers.getAll().length + 1).padStart(4, '0')}`,
    ...req.body
  });
  res.json(c);
});

router.put('/customers/:id', (req, res) => {
  const c = customers.update(req.params.id, req.body);
  if (!c) return res.status(404).json({ error: 'Customer not found' });
  broadcastToMonitors({ type: 'data_update', entity: 'customer', data: c });
  res.json(c);
});

router.put('/customers/:id/notes', (req, res) => {
  const c = customers.addNote(req.params.id, req.body.notes);
  if (!c) return res.status(404).json({ error: 'Customer not found' });
  res.json(c);
});

router.post('/customers/import', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const content = fs.readFileSync(req.file.path, 'utf8');
    const data = JSON.parse(content);
    const result = customers.importFromJSON(Array.isArray(data) ? data : [data]);
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(400).json({ error: 'Invalid JSON file' });
  }
});

// ===================== BOOKINGS =====================
router.get('/bookings', (req, res) => {
  let all = bookings.getAll();
  if (req.query.status) all = all.filter(b => b.status === req.query.status);
  if (req.query.customer_id) all = all.filter(b => b.customer_id === req.query.customer_id);
  res.json(all);
});

router.get('/bookings/overdue', (req, res) => {
  const minHours = parseInt(req.query.min_hours) || 0;
  res.json(bookings.getOverdue(minHours));
});

router.get('/bookings/:id', (req, res) => {
  const b = bookings.getById(req.params.id);
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  res.json(b);
});

router.post('/bookings', (req, res) => {
  const b = bookings.create({
    booking_id: `RNT-${new Date().getFullYear()}-${String(bookings.getAll().length + 1).padStart(5, '0')}`,
    ...req.body
  });
  broadcastToMonitors({ type: 'data_update', entity: 'booking', data: b });
  res.json(b);
});

router.put('/bookings/:id', (req, res) => {
  const b = bookings.update(req.params.id, req.body);
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  broadcastToMonitors({ type: 'data_update', entity: 'booking', data: b });
  res.json(b);
});

router.put('/bookings/:id/remarks', (req, res) => {
  const { remark, author } = req.body;
  const b = bookings.addRemark(req.params.id, remark, author || 'Monitoring Agent');
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  broadcastToMonitors({ type: 'data_update', entity: 'booking', data: b });
  res.json(b);
});

router.post('/bookings/import', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const content = fs.readFileSync(req.file.path, 'utf8');
    const data = JSON.parse(content);
    const result = bookings.importFromJSON(Array.isArray(data) ? data : [data]);
    broadcastToMonitors({ type: 'data_refresh', entity: 'bookings' });
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(400).json({ error: 'Invalid JSON file: ' + e.message });
  }
});

// ===================== CALLS =====================
router.get('/calls', (req, res) => {
  let all = calls.getAll();
  if (req.query.booking_id) all = calls.getByBooking(req.query.booking_id);
  else if (req.query.agent_id) all = calls.getByAgent(req.query.agent_id);
  else if (req.query.recent) all = calls.getRecent(parseInt(req.query.recent) || 50);
  res.json(all);
});

router.get('/calls/:id', (req, res) => {
  const c = calls.getById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Call not found' });
  res.json(c);
});

router.get('/calls/:id/recording', (req, res) => {
  const rec = recordings.get(req.params.id);
  if (!rec) return res.status(404).json({ error: 'Recording not found' });
  res.json(rec);
});

router.post('/calls/:id/end', async (req, res) => {
  const { disposition } = req.body;
  const summary = await generateCallSummary(req.params.id);
  const call = calls.complete(req.params.id, summary, disposition || 'completed', 0.5);
  res.json({ success: true, call, summary });
});

// Manual call initiation (non-WS)
router.post('/calls/initiate', async (req, res) => {
  const { booking_id, customer_id, agent_id, category_id, call_type, phone_number } = req.body;
  
  const booking = booking_id ? bookings.getById(booking_id) : null;
  const customer = customer_id ? customers.getById(customer_id) : null;
  const agent = agents.getById(agent_id);
  const category = category_id ? categories.getById(category_id) : null;

  if (!agent) return res.status(400).json({ error: 'Agent not found' });

  const newCall = calls.create({
    booking_id: booking_id || null,
    customer_id: customer_id || null,
    agent_id,
    category_id: category_id || null,
    call_type: call_type || 'outbound',
    phone_number: phone_number || customer?.phone || 'unknown',
    customer_name: customer?.name || 'Unknown',
    status: 'active',
  });

  if (booking_id) bookings.addCallToHistory(booking_id, newCall.call_id);

  const { generateOpeningMessage } = require('../services/aiService');
  const opening = await generateOpeningMessage(agent, booking, customer, category);
  calls.addMessage(newCall.call_id, { role: 'assistant', content: opening });

  broadcastToMonitors({ type: 'call_update', event: 'call_started', call: calls.getById(newCall.call_id) });

  res.json({ success: true, call: newCall, opening });
});

// ===================== AGENTS =====================
router.get('/agents', (req, res) => {
  res.json(agents.getAll());
});

router.get('/agents/:id', (req, res) => {
  const a = agents.getById(req.params.id);
  if (!a) return res.status(404).json({ error: 'Agent not found' });
  res.json(a);
});

router.post('/agents', (req, res) => {
  const a = agents.create(req.body);
  broadcastToMonitors({ type: 'data_update', entity: 'agent', data: a });
  res.json(a);
});

router.put('/agents/:id', (req, res) => {
  const a = agents.update(req.params.id, req.body);
  if (!a) return res.status(404).json({ error: 'Agent not found' });
  broadcastToMonitors({ type: 'data_update', entity: 'agent', data: a });
  res.json(a);
});

// ===================== CATEGORIES / SCRIPTS =====================
router.get('/categories', (req, res) => {
  res.json(categories.getAll());
});

router.get('/categories/:id', (req, res) => {
  const c = categories.getById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Category not found' });
  res.json(c);
});

router.post('/categories', (req, res) => {
  const c = categories.create(req.body);
  res.json(c);
});

router.put('/categories/:id', (req, res) => {
  const c = categories.update(req.params.id, req.body);
  if (!c) return res.status(404).json({ error: 'Category not found' });
  res.json(c);
});

router.delete('/categories/:id', (req, res) => {
  const ok = categories.delete(req.params.id);
  res.json({ success: ok });
});

// ===================== USERS =====================
router.get('/users', (req, res) => {
  const all = users.getAll().map(({ password, ...u }) => u);
  res.json(all);
});

router.post('/users', (req, res) => {
  const u = users.create(req.body);
  const { password, ...safeU } = u;
  res.json(safeU);
});

router.put('/users/:id', (req, res) => {
  const u = users.update(req.params.id, req.body);
  if (!u) return res.status(404).json({ error: 'User not found' });
  const { password, ...safeU } = u;
  res.json(safeU);
});

router.delete('/users/:id', (req, res) => {
  const ok = users.delete(req.params.id);
  res.json({ success: ok });
});

// ===================== ANALYTICS =====================
router.get('/analytics', (req, res) => {
  res.json(analytics.getSummary());
});

router.get('/analytics/calls-timeline', (req, res) => {
  const allCalls = calls.getAll();
  const grouped = {};
  allCalls.forEach(c => {
    const day = c.started_at ? c.started_at.split('T')[0] : 'unknown';
    if (!grouped[day]) grouped[day] = { date: day, total: 0, resolved: 0, escalated: 0, inbound: 0, outbound: 0 };
    grouped[day].total++;
    if (c.disposition === 'resolved') grouped[day].resolved++;
    if (c.disposition === 'escalated') grouped[day].escalated++;
    if (c.call_type === 'inbound') grouped[day].inbound++;
    if (c.call_type === 'outbound') grouped[day].outbound++;
  });
  res.json(Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date)));
});

// ===================== TTS =====================
router.post('/tts', async (req, res) => {
  const { text, voice = 'nova' } = req.body;
  if (!text) return res.status(400).json({ error: 'Text required' });
  const audio = await textToSpeech(text, voice);
  if (!audio) return res.status(503).json({ error: 'TTS not available' });
  res.set('Content-Type', 'audio/mpeg');
  res.send(audio);
});

// ===================== EXPORT =====================
router.get('/export/bookings', (req, res) => {
  const data = bookings.getAll();
  const buffer = exportData.toXLSX(data, 'Bookings');
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.set('Content-Disposition', 'attachment; filename=bookings.xlsx');
  res.send(buffer);
});

router.get('/export/customers', (req, res) => {
  const data = customers.getAll();
  const buffer = exportData.toXLSX(data, 'Customers');
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.set('Content-Disposition', 'attachment; filename=customers.xlsx');
  res.send(buffer);
});

router.get('/export/calls', (req, res) => {
  const data = calls.getAll().map(c => ({
    call_id: c.call_id,
    booking_id: c.booking_id,
    customer_name: c.customer_name,
    agent_id: c.agent_id,
    call_type: c.call_type,
    status: c.status,
    disposition: c.disposition,
    duration: c.duration_seconds,
    sentiment: c.sentiment_score,
    summary: c.ai_summary,
    started_at: c.started_at,
    ended_at: c.ended_at
  }));
  const buffer = exportData.toXLSX(data, 'Calls');
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.set('Content-Disposition', 'attachment; filename=calls.xlsx');
  res.send(buffer);
});

// ===================== OZONETEL REAL CALLS =====================

function escapeXml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function getOzonetelParams(req) {
    return { ...req.query, ...req.body };
}

async function ozonetelVoiceHandler(req, res) {
    const params = getOzonetelParams(req);
    const callId = params.callId || params.sid || '';
    const event = params.event || '';
    const speechData = params.data || params.speech_result || params.SpeechResult || params.Digits || '';
    const appBaseUrl = (process.env.APP_BASE_URL || '').replace(/\/$/, '');
    const voiceUrl = `${appBaseUrl}/ozonetel/voice?callId=${encodeURIComponent(callId)}`;

    console.log('[Ozonetel] voice hit:', { callId, event, speech: String(speechData).slice(0, 80) });

    if (event === 'Recognize' && speechData) {
        let aiResponse = 'I am sorry, I did not understand that. Could you please repeat?';
        try {
            const { processConversationTurn } = require('../services/aiService');
            const result = await processConversationTurn(callId, speechData, {});
            if (result?.response) aiResponse = result.response;
            calls.addMessage(callId, { role: 'user', content: speechData });
            calls.addMessage(callId, { role: 'assistant', content: aiResponse });

            if (result?.disposition === 'resolved') {
                const xml = `<?xml version="1.0" encoding="UTF-8"?>
<response sid="${escapeXml(callId)}">
  <playtext>${escapeXml(aiResponse)}</playtext>
  <playtext>Thank you for calling Rentelo. Have a great day. Goodbye.</playtext>
</response>`;
                res.set('Content-Type', 'text/xml');
                return res.send(xml);
            }
        } catch (e) {
            console.error('[Ozonetel] AI error:', e.message);
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<response sid="${escapeXml(callId)}">
  <playtext>${escapeXml(aiResponse)}</playtext>
  <recognize type="zena" timeout="10" lang="en-IN" length="5" silence="2" ocr="false">${escapeXml(voiceUrl)}</recognize>
</response>`;
        res.set('Content-Type', 'text/xml');
        return res.send(xml);
    }

    const call = calls.getById(callId);
    const openingText = call?.messages?.[0]?.content || params.text || 'Hello from Rentelo. How can I help you today?';

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<response sid="${escapeXml(callId)}">
  <playtext>${escapeXml(openingText)}</playtext>
  <recognize type="zena" timeout="10" lang="en-IN" length="5" silence="2" ocr="false">${escapeXml(voiceUrl)}</recognize>
</response>`;

    res.set('Content-Type', 'text/xml');
    res.send(xml);
}

async function ozonetelStatusCallbackHandler(req, res) {
    const params = getOzonetelParams(req);
    const callId = params.callId || params.sid || '';
    const status = params.status || params.Status || params.call_status || params.process || '';
    const duration = params.duration || params.Duration || 0;

    console.log(`[Ozonetel] status-callback ${callId}: ${status}, duration: ${duration}s`);

    if (callId) {
        try {
            const call = calls.getById(callId);
            if (call && call.status !== 'completed') {
                const { generateCallSummary } = require('../services/aiService');
                const summary = await generateCallSummary(callId);
                const disposition = ['completed', 'answered', 'normalcallclearing'].includes(String(status).toLowerCase())
                    ? 'resolved' : (status || 'completed');
                calls.complete(callId, summary, disposition, 0.5);
                broadcastToMonitors({ type: 'call_update', event: 'call_ended', call: calls.getById(callId) });
            }
        } catch (e) {
            console.error('[Ozonetel] status callback error:', e.message);
        }
    }

    res.sendStatus(200);
}

router.get('/ozonetel/voice', ozonetelVoiceHandler);
router.post('/ozonetel/voice', ozonetelVoiceHandler);
router.get('/api/ozonetel/voice', ozonetelVoiceHandler);
router.post('/api/ozonetel/voice', ozonetelVoiceHandler);

router.get('/ozonetel/status-callback', ozonetelStatusCallbackHandler);
router.post('/ozonetel/status-callback', ozonetelStatusCallbackHandler);

// Initiate real phone call via Ozonetel
router.post('/calls/make-real', async (req, res) => {
    try {
        const ozonetel = require('../services/ozonetelService');
        const { booking_id, customer_id, agent_id, category_id, phone_number } = req.body;

        if (!phone_number) return res.status(400).json({ error: 'phone_number is required' });
        if (!agent_id) return res.status(400).json({ error: 'agent_id is required' });

        if (!ozonetel.isConfigured()) {
            return res.status(503).json({
                error: 'Ozonetel not configured',
                help: 'Add OZONETEL_API_KEY, OZONETEL_USERNAME, OZONETEL_PHONE_NUMBER, APP_BASE_URL to your .env file'
            });
        }

        const booking = booking_id ? bookings.getById(booking_id) : null;
        const customer = customer_id ? customers.getById(customer_id) : null;
        const agent = agents.getById(agent_id);
        const category = category_id ? categories.getById(category_id) : null;

        if (!agent) return res.status(400).json({ error: 'Agent not found' });

        const { generateOpeningMessage } = require('../services/aiService');
        const opening = await generateOpeningMessage(agent, booking, customer, category);

        const newCall = calls.create({
            booking_id: booking_id || null,
            customer_id: customer_id || null,
            agent_id,
            category_id: category_id || null,
            call_type: 'outbound',
            phone_number,
            customer_name: customer?.name || 'Unknown',
            status: 'active',
            call_channel: 'ozonetel',
        });

        if (booking_id) bookings.addCallToHistory(booking_id, newCall.call_id);
        calls.addMessage(newCall.call_id, { role: 'assistant', content: opening });

        const ozonetelResponse = await ozonetel.makeCall(phone_number, newCall.call_id, opening);

        broadcastToMonitors({ type: 'call_update', event: 'call_started', call: calls.getById(newCall.call_id) });

        res.json({ success: true, call: newCall, ozonetel_response: ozonetelResponse, opening });
    } catch (error) {
        console.error('[Ozonetel] makeCall error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// Check Ozonetel config status
router.get('/ozonetel/status', (req, res) => {
    const ozonetel = require('../services/ozonetelService');
    res.json({
        configured: ozonetel.isConfigured(),
        app_base_url: process.env.APP_BASE_URL || null,
        phone_number: process.env.OZONETEL_PHONE_NUMBER || null,
        username: process.env.OZONETEL_USERNAME || null,
    });
});

// ===================== SCHEDULER STATUS =====================
router.get('/scheduler/upcoming', (req, res) => {
  const { scheduleOutboundCalls } = require('../services/aiService');
  const upcoming = scheduleOutboundCalls();
  res.json(upcoming);
});

// ===================== HEALTH =====================
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    openai: !!process.env.OPENAI_API_KEY,
    version: '1.0.0'
  });
});

module.exports = router;
