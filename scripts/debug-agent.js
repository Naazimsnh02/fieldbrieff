import 'dotenv/config';
import axios from 'axios';

const res = await axios.get(
  `https://api.elevenlabs.io/v1/convai/agents/${process.env.ELEVENLABS_AGENT_ID}`,
  { headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY } }
);

console.log(JSON.stringify(res.data, null, 2));
