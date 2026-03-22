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

  // This is the exact body ElevenLabs sends (confirmed from test logs)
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
        console.log(`      ${r.content.slice(0, 120)}...`);
      });
    } else {
      console.log('  !! NO RESULTS RETURNED');
      if (res.data.error) console.log(`  Error: ${res.data.error}`);
      if (res.data.elapsed_ms === 0) console.log('  !! elapsed_ms=0 means query was empty or rejected early');
    }
  } catch (err) {
    console.error(`Request failed: ${err.message}`);
    if (err.response) {
      console.error(`Response status: ${err.response.status}`);
      console.error(`Response body:`, err.response.data);
    }
  }
}

async function testFirecrawlDirect() {
  console.log('\n=== Testing Firecrawl API directly ===');
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) {
    console.error('!! FIRECRAWL_API_KEY is not set in environment');
    return;
  }
  console.log(`API key present: ${key.slice(0, 8)}...`);

  try {
    const res = await axios.post(
      'https://api.firecrawl.dev/v1/search',
      {
        query: 'NEC receptacle maximum height 210.52',
        limit: 2,
        scrapeOptions: { formats: ['markdown'], onlyMainContent: true }
      },
      {
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );
    console.log(`Firecrawl status: ${res.status}`);
    console.log(`Results count: ${res.data?.data?.length ?? 0}`);
    if (res.data?.data?.length > 0) {
      console.log(`First result: ${res.data.data[0].url}`);
    } else {
      console.log('!! Firecrawl returned 0 results');
      console.log('Raw response:', JSON.stringify(res.data).slice(0, 300));
    }
  } catch (err) {
    console.error(`Firecrawl direct call failed: ${err.message}`);
    if (err.response) {
      console.error(`Status: ${err.response.status}`);
      console.error(`Body:`, JSON.stringify(err.response.data).slice(0, 300));
    }
  }
}

// Load .env
const { config } = await import('dotenv');
config();

await testFirecrawlDirect();

console.log('\n=== Testing local server (make sure npm start is running) ===');
for (const q of TEST_QUERIES) {
  await testWebhook(q);
}
