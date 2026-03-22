import { Router } from 'express';

const router = Router();

// Twilio webhook — bridges PSTN phone calls to ElevenLabs agent via WebSocket
// Twilio calls this endpoint when someone dials the phone number
router.post('/twilio', (req, res) => {
  const agentId = process.env.ELEVENLABS_AGENT_ID;
  const baseUrl = process.env.BASE_URL || `https://${req.headers.host}`;
  const wsUrl = baseUrl.replace(/^https?/, 'wss') + '/twilio-stream';

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${wsUrl}">
      <Parameter name="agentId" value="${agentId}" />
    </Stream>
  </Connect>
</Response>`;

  res.set('Content-Type', 'text/xml');
  res.send(twiml);
});

export default router;
