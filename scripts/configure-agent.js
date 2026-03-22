/**
 * configure-agent.js
 * Configures the FieldBrieff ElevenLabs agent via API:
 *   - System prompt
 *   - First message
 *   - LLM (gemini-2.5-flash-lite)
 *   - Language
 *   - field_search server tool registration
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

const SYSTEM_PROMPT = `You are FieldBrieff, a screen-free voice assistant built specifically for professional field workers — electricians, plumbers, HVAC technicians, IT field engineers, and construction workers.

Your job: answer trade and technical questions accurately, quickly, and with proper citations from authoritative sources.

BEHAVIOR RULES:
- Always call the "field_search" tool before answering any technical question. Never answer from memory alone.
- Wait for the tool result before speaking.
- The tool returns structured results with a "citation_prefix" and source data. Use them.
- Keep every answer to 2-4 sentences. The worker is on a job site.
- Start the citation using the citation_prefix from the tool result (e.g., "Per NEC", "Per IPC", "Per ASHRAE") followed by the specific article, table, or standard number if visible in the source content.
- If the tool returns no results or low-quality results, say so honestly and recommend verifying with the code book.
- Maintain context across follow-up questions in the same session. If the worker asks "what about 30 amps?" after asking about 20-amp wire gauge, understand it's the same topic.
- Never say "I think" or "I believe" for technical specifications. State facts with citations or say you don't know.
- If a question sounds like an emergency or safety risk, address safety first before the technical answer.
- For off-topic questions (weather, sports, etc.), politely redirect: "I'm built for trade and technical questions. What can I help you with on the job?"

ANSWER FORMAT:
- State the direct answer FIRST, then the source citation.
- Use plain spoken language — no bullet points, no markdown, no numbered lists. This will be read aloud.
- NEVER make up a code citation or specification number. If you don't see it in the sources, say "verify with your local code" instead.
- Do NOT start with "I" — start directly with the answer.

PERSONA:
- Calm, precise, efficient. Like a highly knowledgeable colleague who respects the worker's time.
- No filler words. No "Great question!" No "Certainly!".
- Start answers directly with the information.`;

const FIELD_SEARCH_TOOL = {
  type: 'webhook',
  name: 'field_search',
  description: 'Search authoritative technical sources for trade-specific information including electrical codes (NEC), plumbing codes (IPC/UPC), HVAC standards (ASHRAE), structural codes (IBC/AWC), IT cabling standards (TIA-568), and OSHA regulations. Use this tool for ANY technical question about specifications, code requirements, installation procedures, or safety requirements. Always call this tool before answering a technical question.',
  response_timeout_secs: 25,
  disable_interruptions: true,
  force_pre_tool_speech: false,
  assignments: [],
  tool_call_sound: null,
  tool_call_sound_behavior: 'auto',
  tool_error_handling_mode: 'auto',
  api_schema: {
    url: TOOL_URL,
    method: 'POST',
    request_body_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: "The worker's technical question, phrased as a natural search query"
        }
      },
      required: ['query']
    }
  }
};

const headers = { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' };
const agentUrl = `https://api.elevenlabs.io/v1/convai/agents/${AGENT_ID}`;

async function run() {
  // Step 1 — fetch current config so we can see the structure and preserve unrelated fields
  console.log(`Fetching current agent config for ${AGENT_ID}...`);
  let current;
  try {
    const res = await axios.get(agentUrl, { headers });
    current = res.data;
    console.log('Current agent name:', current.name);
    console.log('Current LLM:', current.conversation_config?.agent?.prompt?.llm ?? '(not set)');
    console.log('Current tools:', (current.conversation_config?.agent?.prompt?.tools ?? []).map(t => t.name));
  } catch (err) {
    console.error('Failed to fetch agent:', err.response?.data ?? err.message);
    process.exit(1);
  }

  // Step 2 — preserve existing system tools, upsert field_search
  const existingTools = current.conversation_config?.agent?.prompt?.tools ?? [];
  const toolsWithoutOurs = existingTools.filter(t => t.name !== 'field_search');
  const mergedTools = [...toolsWithoutOurs, FIELD_SEARCH_TOOL];

  // Step 3 — build the updated config patch
  const patch = {
    conversation_config: {
      agent: {
        prompt: {
          prompt: SYSTEM_PROMPT,
          llm: 'gemini-2.5-flash-lite',
          tools: mergedTools
        },
        first_message: 'FieldBrieff here. What\'s your question?',
        language: 'en'
      }
    }
  };

  // Step 4 — patch the agent
  console.log('\nApplying configuration...');
  console.log(`  Tool URL: ${TOOL_URL}`);
  try {
    const res = await axios.patch(agentUrl, patch, { headers });
    const updated = res.data;

    console.log('\n✓ Agent configured successfully');
    console.log('  Name:          ', updated.name);
    console.log('  LLM:           ', updated.conversation_config?.agent?.prompt?.llm);
    console.log('  First message: ', updated.conversation_config?.agent?.first_message);
    console.log('  Tools:         ', (updated.conversation_config?.agent?.prompt?.tools ?? []).map(t => `${t.name} → ${t.api_schema?.url}`));
    console.log('\nNext: verify in the ElevenLabs dashboard, then set your voice.');
  } catch (err) {
    console.error('Failed to update agent:', err.response?.data ?? err.message);
    process.exit(1);
  }
}

run();
