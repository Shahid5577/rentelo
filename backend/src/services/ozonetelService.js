const axios = require('axios');

function isConfigured() {
    return !!(
        process.env.OZONETEL_API_KEY &&
        process.env.OZONETEL_PHONE_NUMBER &&
        process.env.APP_BASE_URL
    );
}

function normalizePhone(phone) {
    let p = phone.replace(/\D/g, '');
    if (p.startsWith('91') && p.length === 12) p = p.slice(2);
    return p;
}

async function makeCall(toPhone, callId, openingText) {
    if (!isConfigured()) {
        throw new Error('Ozonetel not configured.');
    }

    const appBaseUrl = process.env.APP_BASE_URL;
    const normalizedPhone = normalizePhone(toPhone);
    // Keep this URL short/reliable. Large querystrings (like full openingText) often break provider callbacks.
    const voiceUrl = `${appBaseUrl}/ozonetel/voice?callId=${encodeURIComponent(callId)}`;
    const callbackUrl = `${appBaseUrl}/ozonetel/status-callback?callId=${encodeURIComponent(callId)}`;

    console.log('[Ozonetel] Initiating call to:', normalizedPhone);

    // Ozonetel/KooKoo Outbound Call API (outbound_version=2)
    // Docs: http://in1-cpaas.ozonetel.com/outbound/outbound.php
    const payload = {
        api_key: process.env.OZONETEL_API_KEY,
        user_name: process.env.OZONETEL_USERNAME,
        outbound_version: 2,
        phone_no: normalizedPhone,
        caller_id: process.env.OZONETEL_PHONE_NUMBER.replace(/\D/g, ''),
        url: voiceUrl,
        callback_url: callbackUrl,
    };

    const response = await axios.post('https://in1-cpaas.ozonetel.com/outbound/outbound.php',
        new URLSearchParams(payload).toString(),
        {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 15000,
        }
    );

    console.log('[Ozonetel] Response:', response.data);
    return response.data;
}

module.exports = { makeCall, isConfigured };
