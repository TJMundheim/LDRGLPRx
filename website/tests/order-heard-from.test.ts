import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const glp = read('../src/components/glp1/Glp1Landing.astro');
const ppForm = read('../src/components/push-patch/HealthForm.astro');
const ppLanding = read('../src/components/push-patch/PushPatchLanding.astro');
const SLUGS = ['friend', 'facebook', 'instagram', 'google', 'talk', 'book', 'trainer', 'other'];

describe.each([
  ['glp1', glp, 'g1-heard-how', 'g1-heard-who', 'g1-heard-email'],
  ['push patch', ppForm, 'f-heard-how', 'f-heard-who', 'f-heard-email'],
])('%s order form: heard-from question', (_n, src, howId, whoId, emailId) => {
  it('has the optional referrer email field', () => {
    expect(src).toContain('Their email (optional)');
    expect(src).toContain(`id="${emailId}"`);
    expect(src).toContain('type="email"');
    expect(src).toContain('maxlength="120"');
    expect(src).toContain('inputmode="email"');
    expect(src).toContain('short thank-you note from Dr. TJ');
    expect(src).toContain('never what you ordered');
    expect(src).not.toMatch(new RegExp(`id="${emailId}"[^>]*required`));
    expect(src.indexOf(emailId)).toBeGreaterThan(src.indexOf(whoId));
  });
  it('has the optional select and referral input', () => {
    expect(src).toContain('How did you hear about us?');
    expect(src).toContain('Who referred you? (optional)');
    expect(src).toContain("We&rsquo;d like to thank them.".replace('&rsquo;', src.includes('&rsquo;') ? '&rsquo;' : "'"));
    expect(src).toContain(`id="${howId}"`);
    expect(src).toContain(`id="${whoId}"`);
    expect(src).toContain('maxlength="80"');
    expect(src).toContain('Choose one');
    for (const s of SLUGS) expect(src).toContain(`value="${s}"`);
    expect(src).not.toMatch(new RegExp(`id="${howId}"[^>]*required`));
    expect(src).not.toMatch(new RegExp(`id="${whoId}"[^>]*required`));
  });
  it('sits before the consent section', () => {
    expect(src.indexOf(howId)).toBeGreaterThan(-1);
    expect(src.indexOf(howId)).toBeLessThan(src.indexOf('Telehealth consent'));
  });
});

describe('payload email', () => {
  it('glp1 sends heard.email', () => { expect(glp).toContain('g1-heard-email'); expect(glp).toContain('heard.email'); });
  it('push patch sends heard.email in ES5', () => {
    expect(ppLanding).toContain('f-heard-email');
    expect(ppLanding).toContain('h.email');
  });
});

describe('payload', () => {
  it('glp1 sends heard', () => { expect(glp).toMatch(/body\.heard\s*=|heard\s*[:=]/); expect(glp).toContain('g1-heard-how'); });
  it('push patch sends heard', () => {
    expect(ppLanding).toMatch(/payload\.heard\s*=/);
    expect(ppLanding).toContain('f-heard-how');
    expect(ppLanding).toContain('f-heard-who');
  });
});
