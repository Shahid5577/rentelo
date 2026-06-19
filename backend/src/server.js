require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const morgan = require('morgan');
const compression = require('compression');
const helmet = require('helmet');
const cron = require('node-cron');
const fs = require('fs-extra');

const app = express();
const server = http.createServer(app);

// Setup WebSocket
const { setupWebSocket } = require('./services/wsService');
setupWebSocket(server);

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(morgan('dev'));
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure data dirs exist
const dataDirs = [
  path.join(__dirname, '../data/customers'),
  path.join(__dirname, '../data/bookings'),
  path.join(__dirname, '../data/calls'),
  path.join(__dirname, '../data/scripts'),
  path.join(__dirname, '../data/recordings'),
  path.join(__dirname, '../data/logs'),
  path.join(__dirname, '../data/uploads'),
];
dataDirs.forEach(d => fs.ensureDirSync(d));

// Routes
const apiRouter = require('./routes/api');
app.use('/api', apiRouter);
// Also expose webhook endpoints at root for providers that call `/ozonetel/*`
app.use('/', apiRouter);

// Static file serving (for production)
const frontendBuild = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendBuild)) {
  app.use(express.static(frontendBuild));
  app.get('*', (req, res) => res.sendFile(path.join(frontendBuild, 'index.html')));
}

// Cron job: Auto-schedule outbound calls every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  console.log('[Scheduler] Checking for scheduled calls...');
  try {
    const { scheduleOutboundCalls } = require('./services/aiService');
    const { broadcastToMonitors } = require('./services/wsService');
    const { agents, bookings, customers, categories, calls } = require('./services/dataService');
    const { generateOpeningMessage } = require('./services/aiService');

    const scheduled = scheduleOutboundCalls();
    
    for (const item of scheduled) {
      const { booking, category, agent } = item;
      const customer = customers.getById(booking.customer_id);
      
      const newCall = calls.create({
        booking_id: booking.booking_id,
        customer_id: booking.customer_id,
        agent_id: agent.agent_id,
        category_id: category.category_id,
        call_type: 'outbound',
        phone_number: customer?.phone || 'unknown',
        customer_name: customer?.name || 'Unknown',
        status: 'auto_scheduled',
      });

      bookings.addCallToHistory(booking.booking_id, newCall.call_id);
      
      broadcastToMonitors({
        type: 'call_scheduled',
        call: newCall,
        booking,
        customer,
        agent,
        category
      });

      console.log(`[Scheduler] Auto-scheduled call ${newCall.call_id} for ${customer?.name} (${category.name})`);
    }
  } catch (e) {
    console.error('[Scheduler] Error:', e.message);
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Rentelo AI Platform Backend running on port ${PORT}`);
  console.log(`📡 WebSocket server ready at ws://localhost:${PORT}/ws`);
  console.log(`🔑 Groq API Key: ${process.env.GROQ_API_KEY ? '✅ Configured (Free LLaMA 3)' : '❌ Not set — Get free key at console.groq.com'}`);
  console.log(`\n💡 Admin Login: admin / admin123`);
  console.log(`💡 Monitor Login: monitor1 / monitor123\n`);
});

module.exports = { app, server };
