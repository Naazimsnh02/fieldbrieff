import axios from 'axios';

const FIRECRAWL_BASE = 'https://api.firecrawl.dev/v1';

export async function firecrawlSearch(query, options = {}) {
  const { limit = 3, timeout = 15000 } = options;

  try {
    const response = await axios.post(
      `${FIRECRAWL_BASE}/search`,
      {
        query,
        limit,
        scrapeOptions: {
          formats: ['markdown'],
          onlyMainContent: true
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout
      }
    );

    const results = response.data?.data || [];

    return results.map(r => ({
      url: r.url,
      title: r.metadata?.title || '',
      content: r.markdown || r.content || '',
      domain: new URL(r.url).hostname.replace('www.', '')
    }));

  } catch (err) {
    console.error('[Firecrawl] Search error:', err.message);
    if (err.response) {
      console.error('[Firecrawl] Status:', err.response.status);
      console.error('[Firecrawl] Response:', JSON.stringify(err.response.data));
    }
    return [];
  }
}
