# Rentelo AI Platform — Setup Guide

## Quick Start

### 1. Backend
```bash
cd backend
npm install
npm run dev
```

### 2. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```

Open: http://localhost:3000  
Login: admin / admin123

---

## Ozonetel Real Call Setup (Indian Calling ~Rs.0.40/min)

### Step 1 — Sign up at Ozonetel (free trial)
https://ozonetel.com/free-trial/

### Step 2 — Get credentials from Dashboard
Dashboard > Settings > API Credentials
Copy: API Key, Username, Virtual Phone Number

### Step 3 — Expose localhost with ngrok
```bash
ngrok http 5000
# Copy the https://xxxx.ngrok.io URL
```

### Step 4 — Update backend/.env
```
OZONETEL_API_KEY=your_api_key_here
OZONETEL_USERNAME=your_username_here
OZONETEL_PHONE_NUMBER=+91XXXXXXXXXX
APP_BASE_URL=https://xxxx.ngrok.io
```

### Step 5 — Restart backend, then in Call Console:
1. Select AI Agent
2. Enter your mobile number (+919876543210)
3. Click "Call My Number (Ozonetel)"
4. Your phone rings — pick up and talk to AI

---

## Verify config
http://localhost:5000/api/ozonetel/status

---

## Login Credentials
admin / admin123
monitor1 / monitor123
monitor2 / monitor123
