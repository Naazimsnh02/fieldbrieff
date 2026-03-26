import { Router } from 'express';

const router = Router();

// Twilio webhook — bridges PSTN phone calls to ElevenLabs agent via native WebSocket integration
// Twilio calls this endpoint when someone dials +1 (254) 321-2650
// Uses a signed URL so private agents are authenticated before Twilio opens the WebSocket
router.post('/twilio', async (req, res) => {
  const agentId = process.env.ELEVENLABS_AGENT_ID;
  const apiKey  = process.env.ELEVENLABS_API_KEY;

  if (!agentId || !apiKey) {
    console.error('[Webhook] ELEVENLABS_AGENT_ID or ELEVENLABS_API_KEY not set');
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><Response><Say>Configuration error. Please try again later.</Say></Response>`);
    return;
  }

  console.log(`[Webhook] Incoming call from ${req.body?.From || 'unknown'} → routing to agent ${agentId}`);

  // Fetch a signed URL — required for private agents (prevents WebSocket handshake error 31920)
  // Docs: https://elevenlabs.io/docs/conversational-ai/guides/conversational-ai-twilio
  let streamUrl;
  try {
    const signedRes = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id=${agentId}`,
      { headers: { 'xi-api-key': apiKey } }
    );
    if (!signedRes.ok) throw new Error(`ElevenLabs signed URL error: ${signedRes.status}`);
    const { signed_url } = await signedRes.json();
    streamUrl = signed_url.replace(/&/g, '&amp;');
  } catch (err) {
    console.error('[Webhook] Failed to get signed URL:', err.message);
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><Response><Say>Service temporarily unavailable. Please try again later.</Say></Response>`);
    return;
  }

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${streamUrl}" />
  </Connect>
</Response>`;

  res.type('text/xml');
  res.send(twiml);
});

export default router;
