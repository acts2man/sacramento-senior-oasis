// Group only confirmed real inquiries; original records remain untouched.
export function groupLeads(leads) {
  const parents = leads.map((_, i) => i);
  const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const emails = new Map();
  const phones = new Map();
  leads.forEach((lead, i) => {
    if (lead.lead_type !== 'real_lead') return;
    const email = (lead.email ?? '').trim().toLowerCase();
    let phone = (lead.phone ?? '').replace(/\D/g, '');
    if (phone.length === 11 && phone.startsWith('1')) phone = phone.slice(1);
    for (const [key, map] of [[email, emails], [phone, phones]]) {
      if (!key) continue;
      if (map.has(key)) parents[root(i)] = root(map.get(key));
      else map.set(key, i);
    }
  });
  const buckets = new Map();
  leads.forEach((lead, i) => {
    const key = root(i);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(lead);
  });
  return [...buckets.values()].map((members) => {
    const inquiries = [...members].sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || a.id.localeCompare(b.id));
    return { ...inquiries[0], inquiries, first_inquiry_at: inquiries[inquiries.length - 1].created_at };
  });
}
