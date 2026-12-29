import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../src/pages/heritage.astro');
const comp = read('../src/components/push-patch/PushPatchLanding.astro');
const wrapper = read('../src/pages/go/push-patch.astro');
const mode = read('../src/lib/siteMode.ts');
const config = read('../astro.config.mjs');

describe('/heritage page', () => {
  it('renders PushPatchLanding with the Heritage partner', () => {
    expect(page).toContain('PushPatchLanding');
    expect(page).toMatch(/ref:\s*'HERITAGE'/);
    expect(page).toContain("name: 'Heritage Personal Training'");
    expect(page).toContain('https://www.my4mlife.com/heritage');
  });
  it('personalizes the partner with owner details, photo (logo pending)', () => {
    expect(page).toContain("ownerName: 'Rachelle'");
    expect(page).toContain('TODO: Rachelle');
    expect(page).toContain('ownerTitle: undefined');
    expect(page).not.toMatch(/head personal trainer|25 years/i);
    expect(page).toContain("location: '707 Glade Rd, Colleyville, Texas'");
    expect(page).toContain("photo: '/images/partners/heritage/rachelle.jpg'");
    expect(page).toContain('logo: undefined');
    expect(page).toContain('TODO: Heritage Personal Training logo');
  });
  it("carries Rachelle's own line, not the My4MLife identity line", () => {
    expect(page).toMatch(/tagline: 'The most effective way to optimize your health, your fitness gains and your recovery\. Without the pain and inconvenience of needles\.'/);
    expect(comp).not.toContain('identity and your dignity');
    expect(comp).toContain('{partner.tagline && <p class="pp-partner-tag">{partner.tagline}</p>}');
  });
  it('is noindex while not approved, gated by SHOW_HERITAGE', () => {
    expect(mode).toMatch(/const HERITAGE_APPROVED = false/);
    expect(mode).toContain('export const SHOW_HERITAGE = HERITAGE_APPROVED ||');
    expect(mode).toContain("PUBLIC_SHOW_HERITAGE === '1'");
    expect(page).toContain('SHOW_HERITAGE');
    expect(page).toContain('noindex');
    expect(config).toContain('SHOW_HERITAGE');
  });
  it('go/push-patch is a thin wrapper', () => {
    expect(wrapper).toContain('PushPatchLanding');
    expect(wrapper.split('\n').length).toBeLessThan(30);
  });
});

describe('PushPatchLanding partner mode', () => {
  it('writes pp-ref storage for the partner (90 days)', () => {
    expect(comp).toContain('partner');
    expect(comp).toMatch(/define:vars=\{\{[^}]*partnerRef/);
    expect(comp).toContain('90 * 864e5');
  });
  it('has the partner band with name and Rachelle', () => {
    expect(comp).toContain('{partner.name} <span aria-hidden="true">×</span> My4MLife');
    expect(comp).not.toContain('Glade Road');
    expect(comp).toContain('DRAFT — Rachelle to approve');
  });
  it('renders the editorial personal-recommendation hero', () => {
    expect(comp).toContain('Reserved for clients of {partner.name}');
    expect(comp).toContain('A personal recommendation from {partner.ownerName}');
    expect(comp).toContain('How it works for {partner.name} clients');
    expect(comp).toContain('Choose your blend');
    expect(comp).toContain('A licensed physician reviews your order');
    expect(comp).toContain('nothing ships unless it');
    expect(comp).toContain('Great+Vibes');
    expect(comp).toContain('{partner.ownerTitle}');
    expect(comp).toContain('{partner.location}');
  });
  it('shows a photo when set and an aria-hidden monogram otherwise', () => {
    expect(comp).toContain('partner.photo ?');
    expect(comp).toMatch(/<img[^>]*src=\{partner\.photo\}/);
    expect(comp).toContain('alt={`${partner.ownerName}, ${partner.name}`}');
    expect(comp).toMatch(/class="pp-monogram"[^>]*aria-hidden="true"/);
    expect(comp).toContain('(partner.ownerName ?? partner.name).charAt(0)');
    expect(comp).toContain('partner.logo &&');
  });
  it('does not use discount or efficacy copy in the partner band', () => {
    const band = comp.slice(comp.indexOf('<aside class="pp-partner"'), comp.indexOf('</aside>'));
    expect(band).not.toMatch(/discount|% off|cure|guarantee/i);
  });
  it('uses the care coordinator CTA (no SMS) for both partner and non-partner', () => {
    expect(comp).toContain('Have more questions? Schedule a care coordinator call');
    expect(comp).toContain('/consult?src=${PP_COORD_SRC}');
    expect(comp).toContain("partner ? 'heritage' : 'push-patch'");
    expect(comp).toContain('pp_coordinator_click');
    expect(comp).not.toMatch(/Text Dr\. TJ|PP_SMS|sms:/);
    expect(comp).not.toContain('PromoBanner');
  });
  it('titles the partner page "Push Patch · <partner> × My4MLife" and keeps the default title otherwise', () => {
    expect(comp).toContain('`Push Patch · ${partner.name} × My4MLife`');
    expect(comp).toContain("'Push Patch — Needle-Free Peptides Through the Skin — My4MLife'");
  });
});
