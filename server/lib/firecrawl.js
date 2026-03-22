import axios from 'axios';

const FIRECRAWL_BASE = 'https://api.firecrawl.dev/v1';

export async function firecrawlSearch(query, options = {}) {
  const { limit = 5, timeout = 12000 } = options;

  try {
    const response = await axios.post(
      `${FIRECRAWL_BASE}/search`,
      { query, limit },
      {
        headers: {
          'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout
      }
    );

    const results = response.data?.data || [];

    return results
      .map(r => ({
        url: r.url,
        title: r.title || '',
        // Use only the plain-text description — no markdown fallback (markdown contains navigation/SVG junk)
        content: r.description || '',
        domain: new URL(r.url).hostname.replace('www.', '')
      }))
      // Drop results with no useful description
      .filter(r => r.content.length > 40);

  } catch (err) {
    console.error('[Firecrawl] Search error:', err.message);
    if (err.response) {
      console.error('[Firecrawl] Status:', err.response.status);
      console.error('[Firecrawl] Response:', JSON.stringify(err.response.data));
    }
    return [];
  }
}
