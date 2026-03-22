/**
 * Seeds the ElevenLabs Knowledge Base with authoritative regulatory documents.
 *
 * Strategy:
 *  1. Try adding each URL directly via ElevenLabs KB URL endpoint (fast, for simple HTML pages)
 *  2. If ElevenLabs can't parse it ("readability" error), scrape with Firecrawl and upload as text
 *
 * Usage:
 *   node scripts/seed-knowledge-base.js          — seed all missing docs
 *   node scripts/seed-knowledge-base.js --list   — list current KB docs only
 *   node scripts/seed-knowledge-base.js --status — check RAG index status of all docs
 *   node scripts/seed-knowledge-base.js --attach — attach all KB docs to agent
 *
 * Prerequisites: ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID, FIRECRAWL_API_KEY in .env
 */

import axios from 'axios';
import 'dotenv/config';

const API_KEY       = process.env.ELEVENLABS_API_KEY;
const AGENT_ID      = process.env.ELEVENLABS_AGENT_ID;
const FIRECRAWL_KEY = process.env.FIRECRAWL_API_KEY;
const BASE          = 'https://api.elevenlabs.io/v1/convai';
const FC_BASE       = 'https://api.firecrawl.dev/v1';

const headers    = { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' };
const fcHeaders  = { 'Authorization': `Bearer ${FIRECRAWL_KEY}`, 'Content-Type': 'application/json' };

// ---------------------------------------------------------------------------
// Documents to seed — ordered by domain priority
// Only publicly accessible pages with real code text.
// ---------------------------------------------------------------------------
const DOCS = [
  // ── ELECTRICAL ──────────────────────────────────────────────────────────
  { name: 'NEC 2023 Article 210 — Branch Circuits',             url: 'https://up.codes/s/nec/2023/210',           domain: 'electrical' },
  { name: 'NEC 2023 Article 310 — Conductors for General Wiring', url: 'https://up.codes/s/nec/2023/310',        domain: 'electrical' },
  { name: 'NEC 2023 Article 250 — Grounding and Bonding',       url: 'https://up.codes/s/nec/2023/250',           domain: 'electrical' },
  { name: 'NEC 2023 Article 230 — Services',                    url: 'https://up.codes/s/nec/2023/230',           domain: 'electrical' },
  { name: 'OSHA 1910.303 — General Electrical Requirements',    url: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.303', domain: 'electrical' },
  { name: 'OSHA 1910.304 — Wiring Design and Protection',       url: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.304', domain: 'electrical' },
  { name: 'OSHA 1926.416 — Construction Electrical Safety',     url: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.416', domain: 'electrical' },

  // ── PLUMBING ─────────────────────────────────────────────────────────────
  { name: 'IPC 2021 Chapter 6 — Water Supply and Distribution', url: 'https://up.codes/s/ipc/2021/Chapter-6',    domain: 'plumbing' },
  { name: 'IPC 2021 Chapter 7 — Sanitary Drainage',             url: 'https://up.codes/s/ipc/2021/Chapter-7',    domain: 'plumbing' },
  { name: 'IPC 2021 Chapter 9 — Vents',                         url: 'https://up.codes/s/ipc/2021/Chapter-9',    domain: 'plumbing' },

  // ── HVAC ─────────────────────────────────────────────────────────────────
  { name: 'EPA Section 608 — Refrigerant Regulations',          url: 'https://www.epa.gov/section608/section-608-regulations', domain: 'hvac' },
  { name: 'EPA Section 608 — Technician Certification',         url: 'https://www.epa.gov/section608/technician-certification', domain: 'hvac' },
  { name: 'OSHA 1910.269 — HVAC and Electrical Safety',         url: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.269', domain: 'hvac' },

  // ── STRUCTURAL ───────────────────────────────────────────────────────────
  { name: 'IBC 2021 Chapter 16 — Structural Design Loads',      url: 'https://up.codes/s/ibc/2021/Chapter-16',   domain: 'structural' },
  { name: 'IBC 2021 Chapter 23 — Wood Construction',             url: 'https://up.codes/s/ibc/2021/Chapter-23',   domain: 'structural' },

  // ── IT / CABLING ──────────────────────────────────────────────────────────
  { name: 'Cisco — Structured Cabling TIA-568 Reference',       url: 'https://www.cisco.com/c/en/us/support/docs/smb/switches/cisco-small-business-300-series-managed-switches/smb5040-structured-cabling-standards.html', domain: 'it_field' },
];

// ---------------------------------------------------------------------------
// Firecrawl scraper — returns clean markdown text for a URL
// ---------------------------------------------------------------------------
async function scrapeWithFirecrawl(url) {
  const res = await axios.post(
    `${FC_BASE}/scrape`,
    { url, formats: ['markdown'], onlyMainContent: true },
    { headers: fcHeaders, timeout: 30000 }
  );
  const md = res.data?.data?.markdown || '';
  if (md.length < 100) throw new Error('Firecrawl returned too little content');
  // Trim to 90k chars — ElevenLabs KB text limit is ~300k chars total across all docs
  return md.slice(0, 90000);
}

// ---------------------------------------------------------------------------
// ElevenLabs KB API helpers
// ---------------------------------------------------------------------------

async function listKBDocs() {
  const docs = [];
  let cursor = null;
  do {
    const params = { page_size: 100 };
    if (cursor) params.cursor = cursor;
    const res = await axios.get(`${BASE}/knowledge-base`, { headers, params });
    docs.push(...(res.data.documents || []));
    cursor = res.data.has_more ? res.data.next_cursor : null;
  } while (cursor);
  return docs;
}

async function addURLDoc(name, url) {
  const res = await axios.post(`${BASE}/knowledge-base/url`, { url, name }, { headers });
  return res.data;
}

async function addTextDoc(name, text) {
  const res = await axios.post(`${BASE}/knowledge-base/text`, { name, text }, { headers });
  return res.data;
}

async function checkRAGStatus(docId) {
  const res = await axios.post(
    `${BASE}/knowledge-base/${docId}/rag-index`,
    { model: 'multilingual_e5_large_instruct' },
    { headers }
  );
  return res.data;
}

async function attachDocsToAgent(allKBDocs) {
  const agentRes = await axios.get(`${BASE}/agents/${AGENT_ID}`, { headers });
  const existing = agentRes.data?.conversation_config?.agent?.prompt?.knowledge_base || [];
  const existingIds = new Set(existing.map(d => d.id));

  const toAdd = allKBDocs
    .filter(d => d.type !== 'folder' && !existingIds.has(d.id))
    .map(d => ({ id: d.id, type: d.type, name: d.name }));

  if (toAdd.length === 0) {
    console.log('  All docs already attached to agent.');
    return;
  }

  const updated = [...existing, ...toAdd];

  await axios.patch(
    `${BASE}/agents/${AGENT_ID}`,
    { conversation_config: { agent: { prompt: { knowledge_base: updated } } } },
    { headers }
  );
  console.log(`  Attached ${toAdd.length} new doc(s) to agent ${AGENT_ID}`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

async function cmdList() {
  console.log('Fetching current Knowledge Base documents...\n');
  const docs = await listKBDocs();
  if (docs.length === 0) { console.log('  KB is empty.'); return; }
  for (const d of docs) {
    console.log(`  [${d.id}] ${d.name} (${d.type})`);
  }
  console.log(`\nTotal: ${docs.length} document(s)`);
}

async function cmdStatus() {
  console.log('Checking RAG index status for all KB documents...\n');
  const docs = await listKBDocs();
  if (docs.length === 0) { console.log('  KB is empty.'); return; }
  for (const d of docs) {
    if (d.type === 'folder') continue;
    try {
      const s = await checkRAGStatus(d.id);
      const pct = s.progress_percentage != null ? ` ${s.progress_percentage}%` : '';
      console.log(`  ${s.status.padEnd(14)}${pct.padEnd(6)} ${d.name}`);
    } catch (err) {
      console.log(`  ERROR         ${d.name} — ${err.message}`);
    }
    await sleep(300);
  }
}

async function cmdSeed() {
  if (!API_KEY) { console.error('Missing ELEVENLABS_API_KEY in .env'); process.exit(1); }
  if (!FIRECRAWL_KEY) { console.warn('Warning: FIRECRAWL_API_KEY not set — Firecrawl fallback disabled'); }

  console.log('Fetching existing KB documents to avoid duplicates...');
  const existing = await listKBDocs();
  const existingNames = new Set(existing.map(d => d.name));
  const existingURLs  = new Set(existing.filter(d => d.url).map(d => d.url));
  console.log(`  Found ${existing.length} existing doc(s)\n`);

  const created = [];
  let skipped = 0;

  for (const doc of DOCS) {
    if (existingNames.has(doc.name) || existingURLs.has(doc.url)) {
      console.log(`  SKIP     ${doc.name}`);
      skipped++;
      continue;
    }

    // Step 1: try direct URL indexing
    let result = null;
    try {
      result = await addURLDoc(doc.name, doc.url);
      console.log(`  OK (url) ${doc.name}`);
      console.log(`           ID: ${result.id}`);
    } catch (err) {
      const isReadabilityErr = JSON.stringify(err.response?.data || '').includes('readability');
      if (!isReadabilityErr || !FIRECRAWL_KEY) {
        const detail = err.response?.data ? JSON.stringify(err.response.data).slice(0, 120) : err.message;
        console.error(`  FAIL     ${doc.name}`);
        console.error(`           ${detail}`);
        await sleep(500);
        continue;
      }

      // Step 2: fallback — scrape with Firecrawl, upload as text
      console.log(`  RETRY    ${doc.name} — readability failed, trying Firecrawl scrape...`);
      try {
        const text = await scrapeWithFirecrawl(doc.url);
        const label = `${doc.name} [scraped from ${doc.url}]`;
        result = await addTextDoc(label, text);
        console.log(`  OK (txt) ${doc.name}`);
        console.log(`           ID: ${result.id} | ${(text.length / 1000).toFixed(1)}k chars`);
      } catch (fcErr) {
        console.error(`  FAIL     ${doc.name} — Firecrawl: ${fcErr.message}`);
        await sleep(500);
        continue;
      }
    }

    if (result?.id) created.push(result.id);
    await sleep(500);
  }

  console.log(`\nSeeding complete: ${created.length} added, ${skipped} skipped`);

  if (created.length > 0) {
    console.log('\nNew document IDs:');
    created.forEach(id => console.log(`  ${id}`));
    console.log('\nNext steps:');
    console.log('  node scripts/seed-knowledge-base.js --status   (check RAG indexing)');
    console.log('  node scripts/seed-knowledge-base.js --attach   (attach docs to agent)');
  }
}

async function cmdAttach() {
  if (!API_KEY || !AGENT_ID) {
    console.error('Missing ELEVENLABS_API_KEY or ELEVENLABS_AGENT_ID in .env');
    process.exit(1);
  }
  console.log('Fetching all KB documents...');
  const docs = await listKBDocs();
  console.log(`  Found ${docs.length} doc(s)\n`);
  console.log(`Attaching to agent ${AGENT_ID}...`);
  await attachDocsToAgent(docs);
  console.log('\nDone. Verify in the ElevenLabs dashboard under Agent → Knowledge Base.');
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
if (!API_KEY) { console.error('ELEVENLABS_API_KEY not set in .env'); process.exit(1); }

const arg = process.argv[2];
if      (arg === '--list')   await cmdList();
else if (arg === '--status') await cmdStatus();
else if (arg === '--attach') await cmdAttach();
else                         await cmdSeed();
