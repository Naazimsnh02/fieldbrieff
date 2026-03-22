import axios from 'axios';
import 'dotenv/config';

const AGENT_ID = process.env.ELEVENLABS_AGENT_ID;
const API_KEY = process.env.ELEVENLABS_API_KEY;

const URLS_TO_INDEX = [
  'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.303',
  'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.304',
  'https://www.epa.gov/section608/section-608-regulations',
];

async function seedKnowledgeBase() {
  if (!AGENT_ID || !API_KEY) {
    console.error('Missing ELEVENLABS_AGENT_ID or ELEVENLABS_API_KEY in .env');
    process.exit(1);
  }

  console.log(`Seeding knowledge base for agent: ${AGENT_ID}`);

  for (const url of URLS_TO_INDEX) {
    try {
      await axios.post(
        `https://api.elevenlabs.io/v1/convai/agents/${AGENT_ID}/knowledge-base/url`,
        { url },
        { headers: { 'xi-api-key': API_KEY } }
      );
      console.log(`✓ Indexed: ${url}`);
    } catch (err) {
      console.error(`✗ Failed: ${url} — ${err.message}`);
    }
  }

  console.log('\nDone. Check the ElevenLabs dashboard to confirm KB entries.');
}

seedKnowledgeBase();
