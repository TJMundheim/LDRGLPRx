/** Tagged-link maker logic for /link-maker. Pure; no DOM, no network. */
export const BASE = 'https://my4mlife.com';

export const DESTINATIONS = [
  { path: '/', label: 'Home' },
  { path: '/go/glp-1', label: 'GLP-1' },
  { path: '/go/push-patch', label: 'Push Patch' },
  { path: '/consult', label: 'Free care call' },
  { path: '/assessment', label: 'MindSpan assessment' },
  { path: '/pullup', label: 'Pull-up challenge' },
  { path: '/go/count-yourself-skinny', label: 'Count Yourself Skinny' },
] as const;

export const PLACEMENTS = [
  { id: 'facebook-post', label: 'Facebook post', source: 'facebook', medium: 'post' },
  { id: 'facebook-ad', label: 'Facebook ad', source: 'facebook', medium: 'paid' },
  { id: 'instagram-post', label: 'Instagram post', source: 'instagram', medium: 'post' },
  { id: 'instagram-ad', label: 'Instagram ad', source: 'instagram', medium: 'paid' },
  { id: 'email', label: 'Email', source: 'email', medium: 'email' },
  { id: 'text', label: 'Text message', source: 'sms', medium: 'text' },
  { id: 'talk', label: 'Talk or event QR', source: 'talk', medium: 'qr' },
  { id: 'other', label: 'Other', source: 'other', medium: 'referral' },
] as const;

export function slugify(name: string): string {
  return String(name ?? '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

export function buildLink(o: { path: string; placement: string; name: string }): string {
  const path = /^\/[A-Za-z0-9\/._~-]*$/.test((o.path || '').trim()) ? o.path.trim() : '/';
  const p = PLACEMENTS.find((x) => x.id === o.placement) ?? PLACEMENTS[PLACEMENTS.length - 1];
  const campaign = slugify(o.name);
  let q = `utm_source=${p.source}&utm_medium=${p.medium}`;
  if (campaign) q += `&utm_campaign=${campaign}`;
  return `${BASE}${path}?${q}`;
}
