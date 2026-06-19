const WebSocket = require('ws');
const { calls, bookings, customers, agents, categories, recordings } = require('./dataService');
const { processConversationTurn, generateOpeningMessage, generateCallSummary, textToSpeech, analyzeSentiment } = require('./aiService');

let wss = null;
const activeConnections = new Map(); // callId -> ws
const monitorConnections = new Set(); // monitoring dashboards

function setupWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection');
    let connectionType = null;
    let callId = null;

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());
        
        switch (msg.type) {
          case 'register_monitor':
            connectionType = 'monitor';
            monitorConnections.add(ws);
            ws.send(JSON.stringify({ type: 'registered', role: 'monitor' }));
            // Send current active calls
            const activeCalls = calls.getAll().filter(c => c.status === 'active' || c.status === 'initiated');
            ws.send(JSON.stringify({ type: 'active_calls', calls: activeCalls }));
            break;

          case 'initiate_call':
            // Admin/system initiates a call
            const { booking_id, customer_id, agent_id, category_id, call_type, phone_number } = msg;
            const booking = booking_id ? bookings.getById(booking_id) : null;
            const customer = customer_id ? customers.getById(customer_id) : null;
            const agent = agents.getById(agent_id);
            const category = category_id ? categories.getById(category_id) : null;

            if (!agent) {
              ws.send(JSON.stringify({ type: 'error', message: 'Agent not found' }));
              break;
            }

            // Create call record
            const newCall = calls.create({
              booking_id: booking_id || null,
              customer_id: customer_id || null,
              agent_id,
              category_id: category_id || null,
              call_type: call_type || 'outbound',
              phone_number: phone_number || customer?.phone || 'unknown',
              customer_name: customer?.name || 'Unknown Customer',
              status: 'active',
            });

            callId = newCall.call_id;
            connectionType = 'call';
            activeConnections.set(callId, ws);

            // Link to booking
            if (booking_id) {
              bookings.addCallToHistory(booking_id, callId);
            }

            // Generate opening
            const opening = await generateOpeningMessage(agent, booking, customer, category);
            
            calls.addMessage(callId, { role: 'assistant', content: opening });
            
            // Generate TTS if possible
            const audioBuffer = await textToSpeech(opening, agent.voice_type);
            
            ws.send(JSON.stringify({
              type: 'call_started',
              call_id: callId,
              opening_text: opening,
              audio_base64: audioBuffer ? audioBuffer.toString('base64') : null,
              agent: { id: agent.agent_id, name: agent.name, voice_type: agent.voice_type }
            }));

            // Broadcast to monitors
            broadcastToMonitors({
              type: 'call_update',
              event: 'call_started',
              call: calls.getById(callId)
            });
            break;

          case 'customer_message':
            // Customer speaks or types
            if (!callId) {
              ws.send(JSON.stringify({ type: 'error', message: 'No active call' }));
              break;
            }

            const { text, audio_base64 } = msg;
            let customerText = text;

            // Update call with user message (already done in processConversationTurn)
            const result = await processConversationTurn(callId, customerText, {});
            if (!result) break;

            // Generate TTS for AI response
            const currentCall = calls.getById(callId);
            const currentAgent = agents.getById(currentCall?.agent_id);
            const responseAudio = await textToSpeech(result.response, currentAgent?.voice_type || 'nova');

            // Sentiment analysis
            const sentiment = await analyzeSentiment(customerText);

            calls.update(callId, { sentiment_score: sentiment.score, sentiment_level: sentiment.level });

            ws.send(JSON.stringify({
              type: 'ai_response',
              call_id: callId,
              response_text: result.response,
              audio_base64: responseAudio ? responseAudio.toString('base64') : null,
              disposition: result.disposition,
              sentiment: sentiment
            }));

            // Handle disposition changes
            if (result.disposition === 'resolved' || result.disposition === 'transfer') {
              await endCall(callId, result.disposition === 'resolved' ? 'resolved' : 'escalated');
              ws.send(JSON.stringify({ type: 'call_ending', disposition: result.disposition }));
            }

            // Broadcast to monitors
            broadcastToMonitors({
              type: 'call_update',
              event: 'message',
              call_id: callId,
              sentiment,
              disposition: result.disposition
            });
            break;

          case 'end_call':
            if (callId) {
              const summary = await generateCallSummary(callId);
              await endCall(callId, msg.disposition || 'completed', summary);
              ws.send(JSON.stringify({ type: 'call_ended', call_id: callId, summary }));
            }
            break;

          case 'transfer_to_human':
            if (callId) {
              const tSummary = await generateCallSummary(callId);
              await endCall(callId, 'escalated', tSummary);
              ws.send(JSON.stringify({ type: 'transferred', call_id: callId }));
              broadcastToMonitors({
                type: 'transfer_alert',
                call_id: callId,
                summary: tSummary,
                call: calls.getById(callId)
              });
            }
            break;

          case 'ping':
            ws.send(JSON.stringify({ type: 'pong' }));
            break;
        }
      } catch (e) {
        console.error('WS message error:', e.message);
        ws.send(JSON.stringify({ type: 'error', message: e.message }));
      }
    });

    ws.on('close', async () => {
      if (connectionType === 'monitor') {
        monitorConnections.delete(ws);
      } else if (connectionType === 'call' && callId) {
        // Auto-end call if connection drops
        const call = calls.getById(callId);
        if (call && (call.status === 'active' || call.status === 'initiated')) {
          const summary = await generateCallSummary(callId);
          await endCall(callId, 'completed', summary);
        }
        activeConnections.delete(callId);
      }
    });

    ws.on('error', (err) => console.error('WS error:', err.message));
  });

  return wss;
}

async function endCall(callId, disposition, summary) {
  if (!summary) summary = await generateCallSummary(callId);
  
  const call = calls.getById(callId);
  if (!call) return;

  const updatedCall = calls.complete(callId, summary, disposition, call.sentiment_score);
  
  // Save recording/transcript
  recordings.save(callId, {
    call_id: callId,
    booking_id: call.booking_id,
    customer_id: call.customer_id,
    agent_id: call.agent_id,
    messages: call.messages || [],
    summary,
    disposition,
    timestamp: new Date().toISOString()
  });

  // Update booking remarks
  if (call.booking_id) {
    bookings.addRemark(call.booking_id, `AI Call (${callId}): ${summary}`, 'AI Agent');
  }

  // Update agent stats
  if (call.agent_id) {
    agents.incrementStats(call.agent_id, disposition === 'resolved');
  }

  // Broadcast to monitors
  broadcastToMonitors({
    type: 'call_update',
    event: 'call_ended',
    call: updatedCall
  });

  activeConnections.delete(callId);
  return updatedCall;
}

function broadcastToMonitors(data) {
  const msg = JSON.stringify(data);
  monitorConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  });
}

function getWSS() {
  return wss;
}

module.exports = { setupWebSocket, broadcastToMonitors, endCall, getWSS };
