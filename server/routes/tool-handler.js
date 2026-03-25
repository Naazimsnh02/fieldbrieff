import { Router } from 'express';
import { firecrawlSearch } from '../lib/firecrawl.js';
import { classifyDomain, buildSearchQuery, scoreResults, getCitationPrefix } from '../lib/source-trust-index.js';

const router = Router();

async function handleSearch(query, res) {
  const startTime = Date.now();

  if (!query || !query.trim()) {
    return res.json({
      domain: 'general',
      citation_prefix: 'According to',
      results: [],
      elapsed_ms: 0
    });
  }

  console.log(`[Tool] Query received: "${query}"`);

  try {
    const domain = classifyDomain(query);
    const searchQuery = buildSearchQuery(query, domain);
    console.log(`[Tool] Domain: ${domain} | Search: "${searchQuery}"`);

    const rawResults = await firecrawlSearch(searchQuery, { limit: 3 });
    const scoredResults = scoreResults(rawResults, domain);

    const citationPrefix = getCitationPrefix(domain);
    const formattedResults = scoredResults
      .slice(0, 3)
      .map(r => ({
        source: r.domain,
        title: r.title,
        url: r.url,
        content: r.content.slice(0, 1200),
        trusted: r.trustScore === 2
      }));

    const elapsed = Date.now() - startTime;
    console.log(`[Tool] Responded in ${elapsed}ms | Domain: ${domain} | Results: ${formattedResults.length}`);

    res.json({
      domain,
      citation_prefix: citationPrefix,
      results: formattedResults,
      elapsed_ms: elapsed
    });

  } catch (err) {
    console.error('[Tool] Error:', err.message);
    res.json({
      domain: 'general',
      citation_prefix: 'According to',
      results: [],
      error: err.message
    });
  }
}

// GET /tool/search?q=... — test from browser without ElevenLabs credits
router.get('/search', (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.json({
      usage: 'GET /tool/search?q=your+question+here',
      examples: [
        '/tool/search?q=lag+bolt+spacing+for+deck+ledger',
        '/tool/search?q=what+gauge+wire+for+20+amp+circuit',
        '/tool/search?q=minimum+pipe+slope+for+drain+line'
      ]
    });
  }
  handleSearch(query, res);
});

// POST /tool/search — called by ElevenLabs agent during voice conversations
router.post('/search', (req, res) => {
  console.log('[Tool] RAW BODY:', JSON.stringify(req.body));

  const query = req.body?.query
    || req.body?.parameters?.query
    || req.body?.body?.query
    || req.body?.text
    || req.body?.input
    || (typeof req.body === 'string' ? req.body : null);

  if (!query || !query.trim()) {
    console.log('[Tool] Empty query. Keys:', Object.keys(req.body || {}));
  }

  handleSearch(query, res);
});

export default router;
