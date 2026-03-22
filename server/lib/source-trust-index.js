import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const domains = JSON.parse(readFileSync(join(__dirname, '../config/domains.json'), 'utf-8'));

// Classify domain from keywords in the query
export function classifyDomain(query) {
  const lower = query.toLowerCase();
  for (const [key, config] of Object.entries(domains)) {
    if (key === 'general') continue;
    if (config.keywords.some(kw => lower.includes(kw.toLowerCase()))) {
      return key;
    }
  }
  return 'general';
}

// Build a search query with authoritative suffix
export function buildSearchQuery(query, domainKey) {
  const suffix = domains[domainKey]?.query_suffix || domains.general.query_suffix;
  return `${query.trim()} ${suffix}`.trim();
}

// Score results by source trust — authoritative sources rank higher
export function scoreResults(results, domainKey) {
  const config = domains[domainKey] || domains.general;
  const trusted = config.trusted_sources || [];

  return results
    .map(r => {
      const isTrusted = trusted.some(src => {
        const srcHostname = src.split('/')[0]; // strip any path component (e.g. "osha.gov/laws-regs/...")
        return r.domain.includes(srcHostname) || srcHostname.includes(r.domain);
      });
      return { ...r, trustScore: isTrusted ? 2 : 1 };
    })
    .sort((a, b) => b.trustScore - a.trustScore);
}

export function getCitationPrefix(domainKey) {
  return (domains[domainKey] || domains.general).citation_prefix;
}
