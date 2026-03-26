#!/usr/bin/env node
/**
 * test-call.js
 * Makes Twilio call your phone and connects it to the FieldBrieff agent.
 *
 * HOW TO USE:
 *   1. Update YOUR_INDIAN_NUMBER below with your mobile number (e.g. +919876543210)
 *   2. Run: node scripts/test-call.js
 *   3. Pick up when your phone rings — you'll be connected to the agent live
 */

import { config } from 'dotenv';
config();

// ─────────────────────────────────────────────
// UPDATE THIS with your Indian mobile number
// Format: +91 followed by 10-digit number
// Example: +919876543210
// ─────────────────────────────────────────────
const YOUR_PHONE_NUMBER = '+919841868997';
// ─────────────────────────────────────────────

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN  = process.env.TWILIO_AUTH_TOKEN;
const FROM_NUMBER = process.env.TWILIO_PHONE_NUMBER;
const WEBHOOK_URL = `${process.env.BASE_URL}webhook/twilio`;

async function makeTestCall() {
  if (YOUR_PHONE_NUMBER === '+91XXXXXXXXXX') {
    console.error('❌  Please update YOUR_PHONE_NUMBER in scripts/test-call.js before running.');
    process.exit(1);
  }

  console.log('📞  Initiating test call...');
  console.log(`    From : ${FROM_NUMBER}`);
  console.log(`    To   : ${YOUR_PHONE_NUMBER}`);
  console.log(`    Hook : ${WEBHOOK_URL}`);
  console.log('');

  const body = new URLSearchParams({
    From: FROM_NUMBER,
    To:   YOUR_PHONE_NUMBER,
    Url:  WEBHOOK_URL,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID}/Calls.json`,
    {
      method:  'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${ACCOUNT_SID}:${AUTH_TOKEN}`).toString('base64'),
        'Content-Type':  'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );

  const data = await response.json();

  if (response.ok) {
    console.log('✅  Call placed successfully!');
    console.log(`    Call SID : ${data.sid}`);
    console.log(`    Status   : ${data.status}`);
    console.log('');
    console.log('📱  Your phone should ring in a few seconds.');
    console.log('    Pick up and start talking to the FieldBrieff agent.');
  } else {
    console.error('❌  Twilio error:', data.message || JSON.stringify(data));
    process.exit(1);
  }
}

makeTestCall().catch(err => {
  console.error('❌  Unexpected error:', err.message);
  process.exit(1);
});
