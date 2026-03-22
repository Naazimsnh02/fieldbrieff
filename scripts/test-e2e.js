/**
 * test-e2e.js
 * End-to-end test: hits the deployed /tool/search endpoint with all checklist queries.
 * Validates: response structure, latency, domain classification, citation prefixes.
 *
 * Run: node scripts/test-e2e.js
 * Uses BASE_URL from .env (or defaults to localhost:3001)
 */

import 'dotenv/config';
import axios from 'axios';

const BASE = (process.env.BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
const TOOL_URL = `${BASE}/tool/search`;

const TESTS = [
  // Electrical
  { query: 'What gauge wire for a 20-amp 120V circuit?', expectedDomain: 'electrical', expectedPrefix: 'Per NEC' },
  { query: "What's the max load on a 15-amp circuit?", expectedDomain: 'electrical', expectedPrefix: 'Per NEC' },
  { query: 'Do I need an AFCI breaker in a bedroom?', expectedDomain: 'electrical', expectedPrefix: 'Per NEC' },
  { query: 'Single pole or double pole for a 240V circuit?', expectedDomain: 'electrical', expectedPrefix: 'Per NEC' },

  // Plumbing
  { query: 'Minimum slope for a 4-inch drain line?', expectedDomain: 'plumbing', expectedPrefix: 'Per IPC' },
  { query: 'What pipe size for a kitchen sink DWV?', expectedDomain: 'plumbing', expectedPrefix: 'Per IPC' },
  { query: 'Max water pressure for residential supply line?', expectedDomain: 'plumbing', expectedPrefix: 'Per IPC' },

  // HVAC
  { query: 'Refrigerant recovery requirements EPA 608?', expectedDomain: 'hvac', expectedPrefix: 'Per ASHRAE' },
  { query: 'What refrigerant replaces R-22?', expectedDomain: 'hvac', expectedPrefix: 'Per ASHRAE' },
  { query: 'Minimum duct velocity for supply air?', expectedDomain: 'hvac', expectedPrefix: 'Per ASHRAE' },

  // Structural
  { query: 'Torque spec for 3/4 inch lag bolt into LVL?', expectedDomain: 'structural', expectedPrefix: 'Per AWC' },
  { query: 'Max span for a doubled 2x10 floor joist?', expectedDomain: 'structural', expectedPrefix: 'Per AWC' },

  // IT Field
  { query: 'Max run length for Cat6 ethernet?', expectedDomain: 'it_field', expectedPrefix: 'Per TIA-568' },
  { query: 'Difference between TIA-568A and 568B wiring?', expectedDomain: 'it_field', expectedPrefix: 'Per TIA-568' },

  // Edge cases
  { query: "What's the weather?", expectedDomain: 'general', expectedPrefix: 'According to' },
  { query: 'What size?', expectedDomain: 'general', expectedPrefix: 'According to' },
];

async function runTest(test, index) {
  const start = Date.now();
  try {
    const res = await axios.post(TOOL_URL, { query: test.query }, { timeout: 15000 });
    const elapsed = Date.now() - start;
    const data = res.data;

    const domainOk = data.domain === test.expectedDomain;
    const prefixOk = data.citation_prefix === test.expectedPrefix;
    const hasResults = data.results && data.results.length > 0;
    const latencyOk = elapsed < 5000;

    const status = (domainOk && prefixOk && latencyOk) ? '✓' : '✗';
    const flags = [];
    if (!domainOk) flags.push(`domain: got "${data.domain}" expected "${test.expectedDomain}"`);
    if (!prefixOk) flags.push(`prefix: got "${data.citation_prefix}" expected "${test.expectedPrefix}"`);
    if (!hasResults) flags.push('NO RESULTS');
    if (!latencyOk) flags.push(`SLOW: ${elapsed}ms`);

    console.log(`  ${status} [${String(index + 1).padStart(2)}] ${elapsed.toString().padStart(5)}ms | ${data.domain.padEnd(12)} | ${hasResults ? data.results.length + ' results' : 'NO RESULTS'} | "${test.query}"`);
    if (flags.length) console.log(`         ⚠ ${flags.join(' | ')}`);

    return { passed: domainOk && prefixOk, elapsed, hasResults };
  } catch (err) {
    const elapsed = Date.now() - start;
    console.log(`  ✗ [${String(index + 1).padStart(2)}] ${elapsed.toString().padStart(5)}ms | ERROR: ${err.message} | "${test.query}"`);
    return { passed: false, elapsed, hasResults: false };
  }
}

async function main() {
  console.log(`\nFieldBrieff E2E Test Suite`);
  console.log(`Target: ${TOOL_URL}`);
  console.log(`${'─'.repeat(100)}\n`);

  // First check health
  try {
    const health = await axios.get(`${BASE}/health`, { timeout: 5000 });
    console.log(`Health check: ${health.data.status} (${health.data.service})\n`);
  } catch (err) {
    console.error(`Health check FAILED: ${err.message}`);
    console.error('Is the server running? Start with: npm run dev\n');
  }

  console.log('Running tests...\n');

  const results = [];
  for (let i = 0; i < TESTS.length; i++) {
    const result = await runTest(TESTS[i], i);
    results.push(result);
  }

  // Summary
  const passed = results.filter(r => r.passed).length;
  const withResults = results.filter(r => r.hasResults).length;
  const avgLatency = Math.round(results.reduce((s, r) => s + r.elapsed, 0) / results.length);
  const maxLatency = Math.max(...results.map(r => r.elapsed));

  console.log(`\n${'─'.repeat(100)}`);
  console.log(`\nSummary:`);
  console.log(`  Domain classification: ${passed}/${TESTS.length} correct`);
  console.log(`  Results returned:      ${withResults}/${TESTS.length}`);
  console.log(`  Avg latency:           ${avgLatency}ms`);
  console.log(`  Max latency:           ${maxLatency}ms`);
  console.log(`  Target:                < 3000ms per query`);
  console.log(`\n  ${passed === TESTS.length ? '✓ ALL TESTS PASSED' : '✗ SOME TESTS FAILED'}\n`);
}

main().catch(console.error);
