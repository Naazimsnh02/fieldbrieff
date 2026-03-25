import axios from 'axios';

const FIRECRAWL_BASE = 'https://api.firecrawl.dev/v2';

/**
 * Clean markdown for LLM consumption — strip images, link URLs, excess whitespace
 */
function cleanMarkdown(raw) {
  return (raw || '')
    .replace(/!\[.*?\]\(.*?\)/g, '')         // remove images
    .replace(/\[([^\]]*)\]\(.*?\)/g, '$1')   // keep link text, drop URLs
    .replace(/\n{3,}/g, '\n\n')              // collapse blank lines
    .trim();
}

/**
 * Search via Firecrawl v2 with markdown scraping in a single request.
 * v2 returns full page content inline — no separate scrape step needed.
 */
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

    // v2 returns { data: { web: [...] } } instead of v1's { data: [...] }
    const results = response.data?.data?.web || response.data?.data || [];

    return results
      .map(r => {
        const markdown = cleanMarkdown(r.markdown || '');
        // Use scraped markdown if substantial, otherwise fall back to description
        const content = markdown.length > 100 ? markdown.slice(0, 2000) : (r.description || '');
        return {
          url: r.url,
          title: r.title || '',
          content,
          domain: new URL(r.url).hostname.replace('www.', '')
        };
      })
      .filter(r => {
        // Drop results with no useful content or blocked pages
        if (r.content.length < 40) return false;
        if (/access denied|403 forbidden|captcha|please verify|"prefetch"|<script/i.test(r.content.slice(0, 200))) return false;
        return true;
      });

  } catch (err) {
    console.error('[Firecrawl] Search error:', err.message);
    if (err.response) {
      console.error('[Firecrawl] Status:', err.response.status);
      console.error('[Firecrawl] Response:', JSON.stringify(err.response.data));
    }
    return [];
  }
}
