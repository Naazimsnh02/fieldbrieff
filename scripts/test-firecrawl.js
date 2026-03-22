import 'dotenv/config';
import { firecrawlSearch } from '../server/lib/firecrawl.js';
import { classifyDomain, buildSearchQuery, scoreResults, getCitationPrefix } from '../server/lib/source-trust-index.js';

const testQueries = [
  'what gauge wire for a 20 amp circuit',
  'minimum pipe slope for drain line',
  'R-410A refrigerant recovery requirements',
  'cat6 maximum run length',
  'lag bolt spacing for deck ledger'
];

async function runTests() {
  for (const query of testQueries) {
    console.log('\n' + '='.repeat(60));
    console.log(`Query: "${query}"`);

    const domain = classifyDomain(query);
    const searchQuery = buildSearchQuery(query, domain);
    const citationPrefix = getCitationPrefix(domain);

    console.log(`Domain: ${domain}`);
    console.log(`Search: "${searchQuery}"`);
    console.log(`Citation prefix: ${citationPrefix}`);

    const start = Date.now();
    const results = await firecrawlSearch(searchQuery, { limit: 3 });
    const scored = scoreResults(results, domain);
    const elapsed = Date.now() - start;

    console.log(`Results: ${scored.length} in ${elapsed}ms`);
    scored.forEach((r, i) => {
      console.log(`  [${i + 1}] ${r.trustScore === 2 ? '★ TRUSTED' : '  untrusted'} | ${r.domain}`);
      console.log(`       ${r.title}`);
      console.log(`       ${r.content.slice(0, 150).replace(/\n/g, ' ')}...`);
    });
  }
}

runTests().catch(console.error);
