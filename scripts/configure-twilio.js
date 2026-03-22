/**
 * configure-twilio.js
 * Sets the Twilio phone number webhook to point at the FieldBrieff server.
 *
 * Run: node scripts/configure-twilio.js
 * Requires: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, BASE_URL in .env
 */

import 'dotenv/config';
import axios from 'axios';

const SID   = process.env.TWILIO_ACCOUNT_SID;
const TOKEN = process.env.TWILIO_AUTH_TOKEN;
const PHONE = process.env.TWILIO_PHONE_NUMBER;
const BASE  = process.env.BASE_URL;

if (!SID || !TOKEN || !PHONE || !BASE) {
  console.error('Missing required env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, BASE_URL');
  process.exit(1);
}

const WEBHOOK_URL = `${BASE.replace(/\/$/, '')}/webhook/twilio`;

async function run() {
  // Step 1: Find the phone number SID
  console.log(`Looking up phone number ${PHONE}...`);
  const auth = { username: SID, password: TOKEN };

  try {
    const listRes = await axios.get(
      `https://api.twilio.com/2010-04-01/Accounts/${SID}/IncomingPhoneNumbers.json?PhoneNumber=${encodeURIComponent(PHONE)}`,
      { auth }
    );

    const numbers = listRes.data?.incoming_phone_numbers || [];
    if (numbers.length === 0) {
      console.error(`Phone number ${PHONE} not found in your Twilio account.`);
      process.exit(1);
    }

    const numberSid = numbers[0].sid;
    console.log(`Found: ${numberSid}`);
    console.log(`Current voice URL: ${numbers[0].voice_url || '(not set)'}`);

    // Step 2: Update the voice webhook
    console.log(`\nSetting voice webhook → ${WEBHOOK_URL}`);
    const updateRes = await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${SID}/IncomingPhoneNumbers/${numberSid}.json`,
      new URLSearchParams({
        VoiceUrl: WEBHOOK_URL,
        VoiceMethod: 'POST',
      }),
      { auth }
    );

    console.log('\n✓ Twilio configured');
    console.log(`  Phone:     ${updateRes.data.phone_number}`);
    console.log(`  Voice URL: ${updateRes.data.voice_url}`);
    console.log(`  Method:    ${updateRes.data.voice_method}`);
    console.log('\nCall the number to test!');

  } catch (err) {
    console.error('Twilio API error:', err.response?.data ?? err.message);
    process.exit(1);
  }
}

run();
