export const LEAD_SORT_OPTIONS = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'timeline_asc', label: 'Timeline: soonest first' },
  { value: 'timeline_desc', label: 'Timeline: latest first' },
  { value: 'budget_desc', label: 'Budget: highest first' },
  { value: 'budget_asc', label: 'Budget: lowest first' },
];

const timelines = ['immediately', 'within 30 days', '1-3 months', 'just researching'];

function timelineRank(value) {
  const normalized = (value ?? '').trim().toLowerCase().replace(/[–—]/g, '-');
  const rank = timelines.indexOf(normalized);
  return rank < 0 ? null : rank;
}

function budgetRank(value) {
  const normalized = (value ?? '').trim().toLowerCase();
  if (!normalized || /not sure|unknown|unsure/.test(normalized)) return null;
  const match = normalized.match(/\d[\d,]*/);
  if (!match) return null;
  // The lowest bracket precedes the bracket starting at the same amount.
  const amount = Number(match[0].replaceAll(',', ''));
  return /^(under|below|less than)/.test(normalized) ? amount - 1 : amount;
}

export function sortLeads(leads, sort) {
  const selected = LEAD_SORT_OPTIONS.some((option) => option.value === sort) ? sort : 'date_desc';
  const [field, direction] = selected.split('_');
  const sign = direction === 'asc' ? 1 : -1;
  return [...leads].sort((a, b) => {
    const newestFirst = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (field === 'date') return -newestFirst * sign;
    const rank = field === 'timeline' ? timelineRank : budgetRank;
    const left = rank(field === 'timeline' ? a.move_in_timeline : a.budget_range);
    const right = rank(field === 'timeline' ? b.move_in_timeline : b.budget_range);
    // Missing/unknown values stay last in either direction.
    if (left === null && right !== null) return 1;
    if (right === null && left !== null) return -1;
    if (left === null && right === null) return newestFirst;
    return (left - right) * sign || newestFirst;
  });
}