/**
 * Simulates the exact ElevenLabs webhook call format against the local server.
 * Run: node scripts/test-webhook-local.js
 * Make sure the server is running: npm start
 */

import axios from 'axios';

const SERVER_URL = 'http://localhost:3001/tool/search';

const TEST_QUERIES = [
  'NEC maximum height general-purpose receptacles living area',
  'what gauge wire for a 20 amp circuit',
  'minimum pipe slope for drain line'
];

async function testWebhook(query) {
  console.log(`\n--- Testing: "${query}" ---`);
  const body = { query };

  try {
    const start = Date.now();
    const res = await axios.post(SERVER_URL, body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 20000
    });
    const elapsed = Date.now() - start;

    console.log(`Status: ${res.status} | Time: ${elapsed}ms`);
    console.log(`Domain: ${res.data.domain}`);
    console.log(`Citation: ${res.data.citation_prefix}`);
    console.log(`Results: ${res.data.results?.length ?? 0}`);

    if (res.data.results?.length > 0) {
      res.data.results.forEach((r, i) => {
        console.log(`  [${i + 1}] ${r.title} (${r.source}) trusted=${r.trusted}`);
        console.log(`      ${r.content.slice(0, 200)}`);
        console.log();
      });
    } else {
      console.log('  !! NO RESULTS RETURNED');
      if (res.data.error) console.log(`  Error: ${res.data.error}`);
      if (res.data.elapsed_ms === 0) console.log('  !! elapsed_ms=0 — query was empty or rejected early');
    }
  } catch (err) {
    console.error(`Request failed: ${err.message}`);
    if (err.response) {
      console.error(`Response status: ${err.response.status}`);
      console.error(`Response body:`, err.response.data);
    }
  }
}

async function testFirecrawlRaw() {
  console.log('\n=== Raw Firecrawl API response inspection ===');
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) { console.error('!! FIRECRAWL_API_KEY not set'); return; }
  console.log(`API key: ${key.slice(0, 8)}...`);

  const query = 'NEC receptacle maximum height 210.52 dwelling unit';

  for (const [label, payload] of [
    ['v1/search NO scrapeOptions', { query, limit: 2 }],
    ['v1/search WITH scrapeOptions', { query, limit: 2, scrapeOptions: { formats: ['markdown'], onlyMainContent: true } }],
  ]) {
    console.log(`\n--- ${label} ---`);
    try {
      const start = Date.now();
      const res = await axios.post('https://api.firecrawl.dev/v1/search', payload, {
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        timeout: 20000
      });
      console.log(`Time: ${Date.now() - start}ms | Status: ${res.status}`);

      const results = res.data?.data || [];
      console.log(`Results: ${results.length}`);

      if (results.length > 0) {
        const r = results[0];
        console.log(`Fields present: ${Object.keys(r).join(', ')}`);
        console.log(`url: ${r.url}`);
        console.log(`title: ${r.title || r.metadata?.title}`);
        console.log(`description (50 chars): ${(r.description || '').slice(0, 50) || '(empty)'}`);
        console.log(`markdown (50 chars): ${(r.markdown || '').slice(0, 50) || '(empty)'}`);
        console.log(`metadata keys: ${Object.keys(r.metadata || {}).join(', ') || '(none)'}`);
      }
    } catch (err) {
      console.error(`Failed: ${err.message}`);
      if (err.response) console.error(`Status ${err.response.status}:`, JSON.stringify(err.response.data).slice(0, 200));
    }
  }
}

// Load .env
const { config } = await import('dotenv');
config();

await testFirecrawlRaw();

console.log('\n=== Testing local server (npm start must be running) ===');
for (const q of TEST_QUERIES) {
  await testWebhook(q);
}
