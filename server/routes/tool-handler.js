import { Router } from 'express';
import { firecrawlSearch } from '../lib/firecrawl.js';
import { classifyDomain, buildSearchQuery, scoreResults, getCitationPrefix } from '../lib/source-trust-index.js';

const router = Router();

router.post('/search', async (req, res) => {
  const startTime = Date.now();

  const query = req.body?.query || req.body?.parameters?.query || req.body?.body?.query;

  if (!query || !query.trim()) {
    // ElevenLabs dashboard test button sends empty query — return graceful empty result
    return res.json({
      domain: 'general',
      citation_prefix: 'According to',
      results: [],
      elapsed_ms: 0
    });
  }

  console.log(`[Tool] Query received: "${query}"`);

  try {
    // Step 1: Classify domain from query keywords
    const domain = classifyDomain(query);

    // Step 2: Build targeted search query with authoritative suffix
    const searchQuery = buildSearchQuery(query, domain);
    console.log(`[Tool] Domain: ${domain} | Search: "${searchQuery}"`);

    // Step 3: Firecrawl Search — limit 3 for speed
    const rawResults = await firecrawlSearch(searchQuery, { limit: 3 });

    // Step 4: Score by source trust
    const scoredResults = scoreResults(rawResults, domain);

    // Step 5: Format lean results for the agent's LLM — keep content short to reduce LLM processing time
    const citationPrefix = getCitationPrefix(domain);
    const formattedResults = scoredResults
      .slice(0, 3)
      .map(r => ({
        source: r.domain,
        title: r.title,
        content: r.content.slice(0, 400),
        trusted: r.trustScore === 2
      }));

    const elapsed = Date.now() - startTime;
    console.log(`[Tool] Responded in ${elapsed}ms | Domain: ${domain} | Results: ${formattedResults.length}`);

    // Return structured data — the agent's LLM will synthesize the spoken answer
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
});

export default router;
