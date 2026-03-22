import { Router } from 'express';

const router = Router();

// Twilio webhook — bridges PSTN phone calls to ElevenLabs agent via native WebSocket integration
// Twilio calls this endpoint when someone dials +1 (254) 321-2650
// The <Stream> connects the live audio to ElevenLabs' Conversational AI directly — no proxy needed
router.post('/twilio', (req, res) => {
  const agentId = process.env.ELEVENLABS_AGENT_ID;

  if (!agentId) {
    console.error('[Webhook] ELEVENLABS_AGENT_ID not set');
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><Response><Say>Configuration error. Please try again later.</Say></Response>`);
    return;
  }

  console.log(`[Webhook] Incoming call from ${req.body?.From || 'unknown'} → routing to agent ${agentId}`);

  // ElevenLabs native Twilio integration: Twilio streams audio directly to ElevenLabs
  // Docs: https://elevenlabs.io/docs/conversational-ai/guides/conversational-ai-twilio
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="wss://api.elevenlabs.io/v1/convai/twilio/${agentId}" />
  </Connect>
</Response>`;

  res.type('text/xml');
  res.send(twiml);
});

export default router;
