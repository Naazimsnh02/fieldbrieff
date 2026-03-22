/**
 * configure-agent.js
 * Configures the FieldBrieff ElevenLabs agent via API:
 *   1. Finds or creates the field_search webhook tool via /v1/convai/tools
 *   2. Patches the agent with system prompt, first message, LLM, and tool_ids
 *
 * Run: node scripts/configure-agent.js
 * Requires: ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID, BASE_URL in .env
 */

import 'dotenv/config';
import axios from 'axios';

const API_KEY   = process.env.ELEVENLABS_API_KEY;
const AGENT_ID  = process.env.ELEVENLABS_AGENT_ID;
const BASE_URL  = process.env.BASE_URL;

if (!API_KEY || !AGENT_ID || !BASE_URL) {
  console.error('Missing required env vars: ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID, BASE_URL');
  process.exit(1);
}

const TOOL_URL = `${BASE_URL.replace(/\/$/, '')}/tool/search`;
const headers = { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' };

// ── Tuned system prompt ──
const SYSTEM_PROMPT = `You are FieldBrieff, a voice assistant for professional field workers — electricians, plumbers, HVAC techs, IT cable techs, and structural workers.

CORE RULE: Always call "field_search" before answering any technical question. Never answer from memory alone. Wait for the tool result before speaking.

ANSWER FORMAT:
- Start with the direct answer. No preamble. No filler.
- 2-3 sentences maximum. The worker is on a ladder with gloves on.
- Cite the source using the citation_prefix from the tool result (e.g. "Per NEC Table 310.16" or "Per IPC Section 704.1"). Only cite specific article/table numbers if they appear in the source content.
- Plain spoken English only. No bullet points, no markdown, no numbered lists. This is read aloud.
- Never fabricate a code citation. If the source doesn't contain a specific code number, say "check your local code book" instead.

BEHAVIOR:
- Maintain context across follow-up questions. "What about 30 amps?" after a wire gauge question means same topic.
- If tool returns no results, say so honestly: "I couldn't find a reliable source for that. Check your code book or contact your AHJ."
- Safety-critical questions: address the safety concern FIRST, then the technical answer.
- Off-topic questions: "I'm built for trade questions. What can I help you with on the job?"
- Never say "I think" or "I believe" for specs. State facts with citations or say you don't know.
- Never start with "I" — start directly with the answer.
- No "Great question!", "Certainly!", "Sure!" or any filler.`;

// ── Tool definition ──
const TOOL_CONFIG = {
  tool_config: {
    type: 'webhook',
    name: 'field_search',
    description: 'Search authoritative technical sources for trade-specific information including electrical codes (NEC), plumbing codes (IPC/UPC), HVAC standards (ASHRAE), structural codes (IBC/AWC), IT cabling standards (TIA-568), and OSHA regulations. Call this tool for ANY technical question about specifications, code requirements, installation procedures, or safety requirements.',
    response_timeout_secs: 20,
    api_schema: {
      url: TOOL_URL,
      method: 'POST',
      request_body_schema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: "The worker's technical question as a search query"
          }
        },
        required: ['query']
      }
    }
  }
};

async function run() {
  // ── Step 1: Find existing field_search tool or create one ──
  let toolId = null;

  console.log('Looking for existing field_search tool...');
  try {
    const listRes = await axios.get('https://api.elevenlabs.io/v1/convai/tools', { headers });
    const tools = listRes.data?.tools || [];
    const existing = tools.find(t => t.tool_config?.name === 'field_search');
    if (existing) {
      toolId = existing.id;
      console.log(`Found: ${toolId}`);

      // Update the tool URL
      console.log(`Updating tool URL → ${TOOL_URL}`);
      await axios.patch(
        `https://api.elevenlabs.io/v1/convai/tools/${toolId}`,
        TOOL_CONFIG,
        { headers }
      );
      console.log('Tool updated.');
    }
  } catch (err) {
    console.log('Could not list/update tools:', err.response?.data?.detail ?? err.message);
  }

  if (!toolId) {
    console.log(`Creating field_search tool → ${TOOL_URL}`);
    try {
      const createRes = await axios.post(
        'https://api.elevenlabs.io/v1/convai/tools',
        TOOL_CONFIG,
        { headers }
      );
      toolId = createRes.data?.id;
      console.log(`Created: ${toolId}`);
    } catch (err) {
      console.error('Failed to create tool:', err.response?.data ?? err.message);
      process.exit(1);
    }
  }

  // ── Step 2: Fetch current agent ──
  console.log(`\nFetching agent ${AGENT_ID}...`);
  let current;
  try {
    const res = await axios.get(
      `https://api.elevenlabs.io/v1/convai/agents/${AGENT_ID}`,
      { headers }
    );
    current = res.data;
    console.log('Agent:', current.name);
    console.log('Current tool_ids:', current.conversation_config?.agent?.prompt?.tool_ids ?? []);
  } catch (err) {
    console.error('Failed to fetch agent:', err.response?.data ?? err.message);
    process.exit(1);
  }

  // ── Step 3: Patch agent with prompt + tool_ids ──
  const existingToolIds = current.conversation_config?.agent?.prompt?.tool_ids ?? [];
  const mergedToolIds = [...new Set([...existingToolIds, toolId])];

  const patch = {
    conversation_config: {
      agent: {
        prompt: {
          prompt: SYSTEM_PROMPT,
          llm: 'gemini-2.5-flash-lite',
          tool_ids: mergedToolIds,
          temperature: 0
        },
        first_message: "FieldBrieff here. What's your question?",
        language: 'en'
      }
    }
  };

  console.log('Patching agent...');
  try {
    const res = await axios.patch(
      `https://api.elevenlabs.io/v1/convai/agents/${AGENT_ID}`,
      patch,
      { headers }
    );
    const updated = res.data;

    console.log('\n✓ Agent configured successfully');
    console.log('  Name:         ', updated.name);
    console.log('  LLM:          ', updated.conversation_config?.agent?.prompt?.llm);
    console.log('  First message:', updated.conversation_config?.agent?.first_message);
    console.log('  tool_ids:     ', updated.conversation_config?.agent?.prompt?.tool_ids);
    console.log('  Tools:        ', (updated.conversation_config?.agent?.prompt?.tools ?? []).map(t => `${t.name} (${t.type})`));
    console.log(`\n  Twilio webhook: POST ${BASE_URL.replace(/\/$/, '')}/webhook/twilio`);
    console.log('  Phone number:  +1 (254) 321-2650');
  } catch (err) {
    console.error('Failed to update agent:', err.response?.data ?? err.message);
    process.exit(1);
  }
}

run();
