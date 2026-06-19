const axios = require('axios');

function getExotelClient() {
    const sid = process.env.EXOTEL_SID;
    const token = process.env.EXOTEL_TOKEN;
    const subdomain = process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com';

    if (!sid || !token) return null;

    return axios.create({
        baseURL: `https://${subdomain}/v1/Accounts/${sid}`,
        auth: { username: sid, password: token },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
}

async function makeCall(toPhone, callId, openingText) {
    const client = getExotelClient();
    if (!client) throw new Error('Exotel not configured. Add EXOTEL_SID and EXOTEL_TOKEN to .env');

    const appBaseUrl = process.env.APP_BASE_URL;
    if (!appBaseUrl) throw new Error('APP_BASE_URL not set in .env (needed for Exotel webhook)');

    const params = new URLSearchParams({
        From: process.env.EXOTEL_FROM_NUMBER,
        To: toPhone,
        CallerId: process.env.EXOTEL_CALLER_ID,
        Url: `${appBaseUrl}/api/exotel/voice?callId=${callId}&text=${encodeURIComponent(openingText)}`,
        StatusCallback: `${appBaseUrl}/api/exotel/status?callId=${callId}`,
        StatusCallbackEvents: 'terminal',
        TimeLimit: '600',
        TimeOut: '30',
    });

    const response = await client.post('/Calls/connect.json', params.toString());
    return response.data?.Call;
}

async function getCallDetails(exotelCallSid) {
    const client = getExotelClient();
    if (!client) return null;
    const response = await client.get(`/Calls/${exotelCallSid}.json`);
    return response.data?.Call;
}

function isConfigured() {
    return !!(process.env.EXOTEL_SID && process.env.EXOTEL_TOKEN && process.env.EXOTEL_FROM_NUMBER && process.env.EXOTEL_CALLER_ID);
}

module.exports = { makeCall, getCallDetails, isConfigured };
