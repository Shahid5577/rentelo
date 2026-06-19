// AI Service — Using Groq (FREE) for LLM + Browser Web Speech API for TTS
// Get your FREE Groq API key at: https://console.groq.com
// No credit card needed — 14,400 requests/day free

const { calls, bookings, customers, agents, categories, recordings } = require('./dataService');
const fs = require('fs');
const os = require('os');
const path = require('path');
const axios = require('axios');

let groqClient = null;

function getGroqClient() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    const OpenAI = require('openai');
    groqClient = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  return groqClient;
}

function getModel() {
  return process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
}

function buildSystemPrompt(agent, booking, customer, category) {
  const bookingInfo = booking ? `
BOOKING DETAILS:
- Booking ID: ${booking.booking_id}
- Vehicle: ${booking.vehicle_model} (${booking.vehicle_number})
- Status: ${booking.status}
- Pickup Date: ${new Date(booking.pickup_date).toLocaleString('en-IN')}
- Due Date: ${new Date(booking.due_date).toLocaleString('en-IN')}
- Payment Due: INR ${booking.payment_due}
- Penalty Due: INR ${booking.penalty_due}
- Total Due: INR ${booking.total_due}
- Pickup Hub: ${booking.pickup_hub}
- Extensions Used: ${booking.extension_count}/${booking.max_extensions_allowed}
  ` : '';

  const customerInfo = customer ? `
CUSTOMER DETAILS:
- Name: ${customer.name}
- Language Preference: ${customer.preferred_language}
- Loyalty Tier: ${customer.loyalty_tier}
- KYC Status: ${customer.kyc_status}
- Payment History: ${customer.on_time_payment_rate * 100}% on-time rate
- Previous Bookings: ${customer.previous_bookings}
  ` : '';

  const categoryScript = category ? `
CALL SCRIPT/CONTEXT:
${category.script || ''}

AVAILABLE OPTIONS:
${category.ivr_options ? Object.entries(category.ivr_options).map(([k, v]) => `- Press ${k}: ${v.label}`).join('\n') : ''}
  ` : '';

  return `${agent.system_prompt}

${bookingInfo}
${customerInfo}
${categoryScript}

IMPORTANT RULES:
1. You have high IQ (intelligent reasoning), EQ (emotional intelligence), and SQ (social intelligence)
2. Always use the customer's first name
3. Be concise - this is a phone call, keep responses short and natural
4. Detect customer emotions and respond appropriately
5. If customer is angry or frustrated, de-escalate first before solving
6. Never make false commitments
7. If you cannot resolve an issue, offer to escalate to a human agent
8. Keep responses under 80 words for voice clarity
9. Do NOT use bullet points, asterisks, or markdown - plain spoken sentences only

RESPONSE FORMAT: Respond only with what you would say out loud. Plain text only.`;
}

async function processConversationTurn(callId, userMessage, callContext) {
  const client = getGroqClient();
  if (!client) {
    return {
      response: "I'm sorry, I'm having trouble connecting right now. Please hold while I transfer you to an agent.",
      disposition: 'transfer',
      sentiment: 0.3
    };
  }

  const call = calls.getById(callId);
  if (!call) return null;

  const agent = agents.getById(call.agent_id);
  const booking = call.booking_id ? bookings.getById(call.booking_id) : null;
  const customer = call.customer_id ? customers.getById(call.customer_id) : null;
  const category = call.category_id ? categories.getById(call.category_id) : null;

  const systemPrompt = buildSystemPrompt(agent, booking, customer, category);

  const messages = [{ role: 'system', content: systemPrompt }];

  if (call.messages && call.messages.length > 0) {
    call.messages.slice(-10).forEach(msg => {
      messages.push({ role: msg.role, content: msg.content });
    });
  }

  messages.push({ role: 'user', content: userMessage });

  try {
    const completion = await client.chat.completions.create({
      model: getModel(),
      messages,
      max_tokens: 200,
      temperature: 0.7,
      stream: false,
    });

    const aiResponse = completion.choices[0].message.content;

    const lowerResponse = aiResponse.toLowerCase();
    let disposition = 'in_progress';

    if (lowerResponse.includes('transfer') || lowerResponse.includes('connect you to') ||
        lowerResponse.includes('human agent') || lowerResponse.includes('specialist')) {
      disposition = 'transfer';
    } else if (
      (lowerResponse.includes('thank you') || lowerResponse.includes('goodbye') ||
       lowerResponse.includes('have a great') || lowerResponse.includes('take care')) &&
      (lowerResponse.includes('goodbye') || lowerResponse.includes('have a great') ||
       lowerResponse.includes('take care') || lowerResponse.includes('bye'))
    ) {
      disposition = 'resolved';
    }

    const negWords = ['angry', 'frustrated', 'terrible', 'bad', 'worst', 'horrible',
      'problem', 'issue', 'broken', 'failed', 'useless', 'pathetic', 'waste'];
    const posWords = ['great', 'good', 'excellent', 'happy', 'satisfied', 'thank',
      'perfect', 'wonderful', 'awesome', 'appreciate', 'love', 'nice'];
    const negCount = negWords.filter(w => userMessage.toLowerCase().includes(w)).length;
    const posCount = posWords.filter(w => userMessage.toLowerCase().includes(w)).length;
    const sentiment = Math.max(0.1, Math.min(0.9, 0.5 + (posCount - negCount) * 0.15));

    calls.addMessage(callId, { role: 'user', content: userMessage });
    calls.addMessage(callId, { role: 'assistant', content: aiResponse });

    return { response: aiResponse, disposition, sentiment };

  } catch (error) {
    console.error('Groq API error:', error.message);
    if (error.status === 429) {
      return {
        response: "I'm experiencing high traffic right now. Let me transfer you to our support team.",
        disposition: 'transfer',
        sentiment: 0.4
      };
    }
    return {
      response: "I apologize, I'm experiencing a technical issue. Let me transfer you to one of our agents right away.",
      disposition: 'transfer',
      sentiment: 0.3
    };
  }
}

async function generateOpeningMessage(agent, booking, customer, category) {
  const client = getGroqClient();

  if (category && category.script) {
    let script = category.script;
    if (customer) script = script.replace(/{{customer_name}}/g, customer.name.split(' ')[0]);
    if (booking) {
      script = script.replace(/{{vehicle_model}}/g, booking.vehicle_model || '');
      script = script.replace(/{{pickup_hub}}/g, booking.pickup_hub || '');
      script = script.replace(/{{total_due}}/g, booking.total_due || 0);
      script = script.replace(/{{payment_due}}/g, booking.payment_due || 0);
      script = script.replace(/{{due_date}}/g, booking.due_date ? new Date(booking.due_date).toLocaleDateString('en-IN') : '');
      script = script.replace(/{{pickup_date}}/g, booking.pickup_date ? new Date(booking.pickup_date).toLocaleDateString('en-IN') : '');
      script = script.replace(/{{pickup_time}}/g, booking.pickup_date ? new Date(booking.pickup_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
      script = script.replace(/{{due_time}}/g, booking.due_date ? new Date(booking.due_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
    }
    script = script.replace(/{{[^}]+}}/g, '');
    return script;
  }

  if (!client) {
    return `Hello ${customer?.name?.split(' ')[0] || 'there'}, this is ${agent.name} calling from Rentelo. How can I help you today?`;
  }

  try {
    const completion = await client.chat.completions.create({
      model: getModel(),
      messages: [
        {
          role: 'system',
          content: `You are ${agent.name}, an AI customer support agent for Rentelo vehicle rental. Generate a natural, warm phone call opening. Keep it under 50 words. Plain text only.`
        },
        {
          role: 'user',
          content: `Generate opening for a ${category?.name || 'support'} call.
Customer: ${customer?.name?.split(' ')[0] || 'Customer'}
${booking ? `Vehicle: ${booking.vehicle_model}, Due: ${new Date(booking.due_date).toLocaleDateString('en-IN')}, Amount: INR ${booking.total_due}` : ''}
Purpose: ${category?.description || 'General customer support'}`
        }
      ],
      max_tokens: 100,
      temperature: 0.7,
    });
    return completion.choices[0].message.content;
  } catch (e) {
    return `Hello ${customer?.name?.split(' ')[0] || 'there'}, this is ${agent.name} calling from Rentelo. How can I help you today?`;
  }
}

async function generateCallSummary(callId) {
  const client = getGroqClient();
  const call = calls.getById(callId);
  if (!call || !call.messages || call.messages.length === 0) return 'No conversation recorded.';

  if (!client) {
    return `Call completed. ${call.messages.length} messages exchanged. Disposition: ${call.disposition || 'completed'}.`;
  }

  const transcript = call.messages
    .map(m => `${m.role === 'user' ? 'Customer' : 'Agent'}: ${m.content}`)
    .join('\n');

  try {
    const completion = await client.chat.completions.create({
      model: getModel(),
      messages: [
        {
          role: 'system',
          content: 'Summarize this vehicle rental support call in 2-3 sentences. Include: what the customer needed, what was resolved, and any next steps. Plain text only.'
        },
        { role: 'user', content: transcript }
      ],
      max_tokens: 150,
      temperature: 0.3,
    });
    return completion.choices[0].message.content;
  } catch (e) {
    return `Call completed with ${call.messages.length} message exchanges.`;
  }
}

// TTS handled by browser Web Speech API on frontend
async function textToSpeech(text, voiceType) {
  return null;
}

async function analyzeSentiment(text) {
  const client = getGroqClient();

  if (!client) {
    const negWords = ['angry', 'frustrated', 'terrible', 'bad', 'worst', 'horrible', 'problem'];
    const posWords = ['great', 'good', 'excellent', 'happy', 'satisfied', 'thank', 'perfect'];
    const negCount = negWords.filter(w => text.toLowerCase().includes(w)).length;
    const posCount = posWords.filter(w => text.toLowerCase().includes(w)).length;
    const score = Math.max(0.1, Math.min(0.9, 0.5 + (posCount - negCount) * 0.15));
    return {
      score,
      level: score > 0.6 ? 'positive' : score > 0.4 ? 'neutral' : score > 0.2 ? 'negative' : 'critical',
      emotions: []
    };
  }

  try {
    const completion = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: 'Analyze sentiment. Respond ONLY with JSON: {"score": 0.0-1.0, "level": "positive|neutral|negative|critical", "emotions": ["emotion1"]}'
        },
        { role: 'user', content: text }
      ],
      max_tokens: 80,
      temperature: 0.1,
    });
    const raw = completion.choices[0].message.content.trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    throw new Error('No JSON');
  } catch (e) {
    return { score: 0.5, level: 'neutral', emotions: [] };
  }
}

async function transcribeAudioFromUrl(audioUrl) {
  const client = getGroqClient();
  if (!client || !audioUrl) return '';
  const tmpFile = path.join(os.tmpdir(), `rentelo-${Date.now()}.mp3`);
  try {
    const resp = await axios.get(audioUrl, { responseType: 'arraybuffer', timeout: 15000 });
    fs.writeFileSync(tmpFile, Buffer.from(resp.data));
    const result = await client.audio.transcriptions.create({
      file: fs.createReadStream(tmpFile),
      model: 'whisper-large-v3-turbo',
      language: 'en'
    });
    return (result?.text || '').trim();
  } catch (e) {
    return '';
  } finally {
    try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch {}
  }
}

function scheduleOutboundCalls() {
  const allBookings = bookings.getAll();
  const allCategories = categories.getActive();
  const allAgents = agents.getActive();
  const now = new Date();
  const scheduled = [];

  allBookings.forEach(booking => {
    if (!['active', 'overdue'].includes(booking.status)) return;

    allCategories.forEach(cat => {
      if (cat.type !== 'outbound') return;

      const refDate = cat.trigger === 'before_pickup' ? new Date(booking.pickup_date)
        : cat.trigger === 'before_drop' ? new Date(booking.due_date)
        : cat.trigger === 'after_drop' ? new Date(booking.due_date)
        : cat.trigger === 'after_pickup' ? new Date(booking.pickup_date)
        : null;

      if (!refDate) return;

      const offsetMs = cat.offset_hours * 60 * 60 * 1000;
      const callTime = cat.trigger.startsWith('before')
        ? new Date(refDate.getTime() - offsetMs)
        : new Date(refDate.getTime() + offsetMs);

      const diffMinutes = (callTime - now) / (1000 * 60);

      if (diffMinutes >= 0 && diffMinutes <= 5) {
        const existingCalls = calls.getByBooking(booking.booking_id);
        const alreadyCalled = existingCalls.some(c =>
          c.category_id === cat.category_id &&
          new Date(c.started_at).toDateString() === now.toDateString()
        );

        if (!alreadyCalled) {
          const eligibleAgent = allAgents.find(a =>
            a.campaign_types && a.campaign_types.includes(cat.category_id)
          ) || allAgents[0];

          if (eligibleAgent) {
            scheduled.push({ booking, category: cat, agent: eligibleAgent, callTime });
          }
        }
      }
    });
  });

  return scheduled;
}

module.exports = {
  processConversationTurn,
  generateOpeningMessage,
  generateCallSummary,
  textToSpeech,
  analyzeSentiment,
  transcribeAudioFromUrl,
  scheduleOutboundCalls,
  buildSystemPrompt
};
