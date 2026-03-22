const DOMAIN_LABELS = {
  electrical: 'Electrical',
  plumbing: 'Plumbing',
  hvac: 'HVAC',
  it_field: 'IT / Cabling',
  structural: 'Structural',
  general: 'General',
};

const DOMAIN_ICONS = {
  electrical: '\u26A1',
  plumbing: '\uD83D\uDCA7',
  hvac: '\u2744\uFE0F',
  it_field: '\uD83D\uDD0C',
  structural: '\uD83C\uDFD7\uFE0F',
  general: '\uD83D\uDD0D',
};

export default function DomainBadge({ domain }) {
  const key = domain || 'general';
  return (
    <span className={`domain-badge ${key}`}>
      <span>{DOMAIN_ICONS[key] || '\uD83D\uDD0D'}</span>
      {DOMAIN_LABELS[key] || key}
    </span>
  );
}
