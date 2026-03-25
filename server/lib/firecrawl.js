import axios from 'axios';

const FIRECRAWL_BASE = 'https://api.firecrawl.dev/v1';

export async function firecrawlSearch(query, options = {}) {
  const { limit = 3, timeout = 10000 } = options;

  try {
    const response = await axios.post(
      `${FIRECRAWL_BASE}/search`,
      { query, limit, scrapeOptions: { formats: ['markdown'] } },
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
      .map(r => {
        // Prefer scraped markdown (actual page content) over meta description
        // Strip images, links, and excessive whitespace to keep content clean for LLM
        const rawMarkdown = (r.markdown || '')
          .replace(/!\[.*?\]\(.*?\)/g, '')      // remove images
          .replace(/\[([^\]]*)\]\(.*?\)/g, '$1') // keep link text, drop URLs
          .replace(/\n{3,}/g, '\n\n')            // collapse blank lines
          .trim()
          .slice(0, 1500);
        const content = rawMarkdown.length > 100 ? rawMarkdown : (r.description || '');
        return {
          url: r.url,
          title: r.title || '',
          content,
          domain: new URL(r.url).hostname.replace('www.', '')
        };
      })
      // Drop results with no useful content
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
