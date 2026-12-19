import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
// The server's source of truth. If either side changes alone, the first block below fails.
import * as server from '../../lambdas/_shared/push-patch-checkout/src/stacks';
import {
  STACK_OFFERS, STACK_OFF_USD, STACK_SCREEN_VERSIONS, STACK_CONSENT_VERSIONS, STACK_QUESTIONS, STACK_COPY, TESA_COPY, STACK_MESSAGES, STACK_BOXES,
  stackOffer, stackScreenResult, buildStackBody, declinedAddOn, STACK_REFUND, stackNotCharged, stackConsent, stackPriceText,
} from '../src/data/glpStacks';
import { GLP1_PRODUCTS, GLP1_CONSENT_VERSION } from '../src/data/glp1';
import { SCREENING } from '../src/data/screening';
import { paymentCopy } from '../src/data/paymentCopy';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const KINDS = ['tesa', 'super'] as const;
const GLP_IDS = SCREENING['glp1'].knockouts.map((k) => k.id);
const allNo = (kind: 'tesa' | 'super') => Object.fromEntries([...GLP_IDS, ...STACK_QUESTIONS[kind].map((q) => q.id)].map((id) => [id, id === 'suitableArea']));

describe('stack data matches the server file (stacks.ts)', () => {
  it('skus, names, list prices and auto-ship prices', () => {
    const mine = KINDS.flatMap((k) => Object.values(STACK_OFFERS[k]));
    expect(mine.map((o) => o.skuId).sort()).toEqual([...server.STACK_SKUS].sort());
    for (const o of mine) {
      const kind = server.stackKind(o.skuId)!;
      expect(o.name, o.skuId).toBe(server.STACK_NAMES[o.skuId]);
      expect(o.listUsd * 100, o.skuId).toBe(server.STACK_LIST_CENTS[o.skuId]);
      expect(o.autoUsd * 100, o.skuId).toBe(server.STACK_LIST_CENTS[o.skuId] - server.STACK_OFF_CENTS[kind]);
    }
    for (const k of KINDS) expect(STACK_OFF_USD[k] * 100).toBe(server.STACK_OFF_CENTS[k]);
  });
  it('screening and consent versions', () => {
    expect(STACK_SCREEN_VERSIONS).toEqual(server.STACK_SCREEN_VERSIONS);
    expect(STACK_CONSENT_VERSIONS).toEqual({ tesa: 'consent-telehealth-glp1-tesa-v1', super: 'consent-telehealth-glp1-super-v1' });
    expect(STACK_CONSENT_VERSIONS).toEqual((server as any).STACK_CONSENT_VERSIONS);
  });
  it('every GLP maps to its own stack', () => {
    for (const k of KINDS) for (const p of GLP1_PRODUCTS) {
      const o = stackOffer(k, p.skuId)!;
      expect(server.glpBaseSku(o.skuId)).toBe(p.skuId);
      expect(server.stackKind(o.skuId)).toBe(k);
      expect(stackOffer(k, o.skuId)).toEqual(o); // the super page passes the stack sku itself
    }
    expect(stackOffer('tesa', 'push-patch-x')).toBeNull();
  });
  it('the box list says patch in the same boxes as the server', () => {
    expect(STACK_BOXES.map((b) => b.patch)).toEqual([1, 2, 3].map((n) => server.boxHasPatch('glp1-sema-super', n)));
  });
  it('prices TJ approved', () => {
    const row = (k: 'tesa' | 'super') => GLP1_PRODUCTS.map((p) => [stackOffer(k, p.skuId)!.autoUsd, stackOffer(k, p.skuId)!.listUsd]);
    expect(row('tesa')).toEqual([[524, 599], [574, 649], [620, 695]]);
    expect(row('super')).toEqual([[949, 1049], [999, 1099], [1049, 1149]]);
    expect(stackPriceText(1049)).toBe('$1,049');
    expect(stackPriceText(524)).toBe('$524');
  });
});

describe('stack screening', () => {
  it('extra question ids follow the contract', () => {
    expect(STACK_QUESTIONS.tesa.map((q) => [q.id, q.kind])).toEqual([['cancer', 'knockout'], ['pituitary', 'knockout'], ['tesa-allergy', 'knockout']]);
    expect(STACK_QUESTIONS.super.map((q) => [q.id, q.kind])).toEqual([
      ['cancer', 'knockout'], ['pituitary', 'knockout'], ['tesa-allergy', 'knockout'],
      ['seizures', 'knockout'], ['pacemaker', 'knockout'], ['suitableArea', 'area'], ['woundOrScar', 'placement'],
    ]);
  });
  it('patch questions reuse the Push Patch wording and note', () => {
    const pp = SCREENING['push-patch'], by = Object.fromEntries(STACK_QUESTIONS.super.map((q) => [q.id, q]));
    expect(by['seizures'].question).toBe(pp.knockouts[0].question);
    expect(by['pacemaker'].question).toBe(pp.knockouts[1].question);
    expect(by['suitableArea'].question).toBe(pp.suitableAreaQuestion);
    expect(by['woundOrScar'].question).toBe(pp.placement[0].question);
    expect(by['woundOrScar'].ifYes).toBe(pp.placement[0].ifYes);
  });
  it('tells a GLP knockout apart from a stack-only knockout', () => {
    for (const k of KINDS) {
      expect(stackScreenResult(k, allNo(k))).toBe('pass');
      expect(stackScreenResult(k, { ...allNo(k), cancer: true })).toBe('stack');
      expect(stackScreenResult(k, { ...allNo(k), cancer: true, pancreatitis: true })).toBe('glp');
    }
    expect(stackScreenResult('super', { ...allNo('super'), suitableArea: false })).toBe('stack');
    expect(stackScreenResult('super', { ...allNo('super'), pacemaker: true })).toBe('stack');
    expect(stackScreenResult('super', { ...allNo('super'), woundOrScar: true })).toBe('pass');
  });
});

describe('POST body for a stack', () => {
  const base = {
    autoShip: true,
    health: { dob: '1980-01-02', sex: 'female' as const, heightFt: 5, heightIn: 6, weightLb: 200, conditions: ['none'], safetyHistory: ['none'], priorGlp1: 'never' as const, interactingMeds: ['none'], otherMeds: 'none', allergies: 'none' },
    typedName: 'Test Person', contact: { firstName: 'Test', lastName: 'Person', email: 't@example.com', phone: '5551234567' },
    tesa: { sugarOrRetinopathy: true, ghUse: false, pastCancer: true },
  };
  it('tesa: exact contract body', () => {
    const b = buildStackBody({ ...base, kind: 'tesa', skuId: 'glp1-sema-tesa', answers: allNo('tesa'), ref: 'JANE-1' });
    expect(b).toEqual({
      lane: 'glp1', skuId: 'glp1-sema-tesa', autoShip: true,
      screening: { version: 'glp1-tesa-screen-v1', answers: Object.fromEntries([...GLP_IDS, 'cancer', 'pituitary', 'tesa-allergy'].map((i) => [i, false])) },
      health: { ...base.health, tesa: { sugarOrRetinopathy: true, ghUse: false, pastCancer: true } },
      signature: { typedName: 'Test Person' }, contact: base.contact, followUpCall: false,
      consentVersion: 'consent-telehealth-glp1-tesa-v1', ref: 'JANE-1',
    });
  });
  it('super: adds health.patch, suitableArea true, and keeps woundOrScar out of the screening answers', () => {
    const b = buildStackBody({ ...base, kind: 'super', skuId: 'glp1-reta-super', answers: { ...allNo('super'), woundOrScar: true } });
    expect(b.screening.version).toBe('glp1-super-screen-v1');
    expect(b.consentVersion).toBe('consent-telehealth-glp1-super-v1');
    expect(Object.keys(b.screening.answers).sort()).toEqual([...GLP_IDS, 'cancer', 'pituitary', 'tesa-allergy', 'seizures', 'pacemaker', 'suitableArea'].sort());
    expect(b.screening.answers['suitableArea']).toBe(true);
    expect(b.health.patch).toEqual({ woundOrScar: true });
    expect(b.health.tesa).toEqual(base.tesa);
  });
  it('a stack never carries the plain GLP versions', () => {
    const s = JSON.stringify(buildStackBody({ ...base, kind: 'tesa', skuId: 'glp1-sema-tesa', answers: allNo('tesa') }));
    expect(s).not.toContain('glp1-screen-v1');
    expect(s).not.toContain(GLP1_CONSENT_VERSION);
  });
});

describe('GLP alone after the add-on was ruled out', () => {
  it('keeps only the failed tesamorelin answers, never the patch ones', () => {
    expect(declinedAddOn(allNo('tesa'))).toEqual([]);
    expect(declinedAddOn({ ...allNo('tesa'), cancer: true, 'tesa-allergy': true })).toEqual(['cancer', 'tesa-allergy']);
    expect(declinedAddOn({ ...allNo('super'), seizures: true, pacemaker: true, suitableArea: false, pituitary: true })).toEqual(['pituitary']);
  });
  it('tells the patient the physician will see it', () => {
    expect(STACK_COPY.fitSeen).toMatch(/physician will see/);
  });
});

describe('refund policy wording', () => {
  it('states both discounts, the 4-week rhythm, approval first and how to cancel', () => {
    expect(STACK_REFUND).toMatch(/starts only after approval/);
    expect(STACK_REFUND).toContain(`$${STACK_OFF_USD.tesa} off`);
    expect(STACK_REFUND).toContain(`$${STACK_OFF_USD.super} off`);
    expect(STACK_REFUND).toContain('Cancel at least 48 hours before the next billing date by writing to support@my4mlife.com.');
  });
});

describe('how long auto-ship runs: one wording everywhere', () => {
  const YOU = 'until you cancel or your prescription’s refills run out';
  it('page, box above the button, consent and refund policy', () => {
    for (const t of [STACK_COPY.addAuto, STACK_COPY.superTerms, STACK_REFUND, stackNotCharged(stackOffer('tesa', 'glp1-sema')!, 'auto')]) expect(t).toContain(YOU);
    for (const k of KINDS) expect(stackConsent(k).after.join(' ')).toContain('every 4 weeks until I cancel or my prescription’s refills run out');
    const all = JSON.stringify([STACK_COPY, STACK_REFUND, STACK_BOXES]);
    for (const m of all.match(/until you cancel.{0,40}/g)!) expect(m).toMatch(/^until you cancel or your prescription’s refills/);
  });
});

describe('price wording in the not-charged box', () => {
  it('auto-ship states the exact lower price twice', () => {
    const t = stackNotCharged(stackOffer('tesa', 'glp1-sema')!, 'auto');
    expect(t).toContain('GLP-1 · Sema (semaglutide) + Tesamorelin');
    expect(t).toContain('your card is charged $524, then $524 every 4 weeks until you cancel or your prescription’s refills run out.');
    expect(t).not.toMatch(/ambassador/);
  });
  it('one month states the full price and the ambassador line, never an exact lower price', () => {
    const t = stackNotCharged(stackOffer('super', 'glp1-reta')!, 'once');
    expect(t).toContain('$1,149');
    expect(t).toContain('If you came through an ambassador’s link, the lower price shows at checkout.');
    expect(t).not.toContain('$1,049');
  });
});

describe('consent wording', () => {
  for (const kind of KINDS) it(`${kind}: names everything, says what is not known, keeps today’s payment promises`, () => {
    const c = stackConsent(kind);
    const t = [...c.before, ...c.risks, ...c.after].join(' ');
    expect(t).toContain('{glp}');
    expect(t).toContain('tesamorelin');
    expect(t.includes('Metabolic Push Patch')).toBe(kind === 'super');
    expect(t).toMatch(/compounded/);
    expect(t).toMatch(/not FDA-approved/);
    expect(t).toMatch(/not been studied together/);
    for (const r of [/raise blood sugar/i, /IGF-1/, /where the shot goes in/, /joint pain or swelling/i, /allergic reaction/i]) expect(t).toMatch(r);
    for (const s of ['charged only if the physician approves my order', 'never more', 'If I am not cleared, I am not charged', 'it begins only after approval', 'cannot be returned or refunded']) expect(t).toContain(s);
    expect(t).toContain('I will call 911');
    expect(t).toContain('resident of the United States');
  });
});

describe('consent text is tied to its version', () => {
  // If one of these fails, the wording a patient signs has changed: bump the version here and in stacks.ts, then update the hash.
  it.each([['tesa', '23a2256659313eb2'], ['super', 'd20267baecadd7df']] as const)('%s', (kind, hash) => {
    expect(createHash('sha256').update(JSON.stringify(stackConsent(kind))).digest('hex').slice(0, 16), STACK_CONSENT_VERSIONS[kind]).toBe(hash);
  });
  it('takes nothing from the plain GLP page', () => {
    expect(read('../src/data/glpStacks.ts')).not.toMatch(/paymentCopy|\bPAY\b/);
    expect(read('../src/components/glp1/Glp1Landing.astro')).toContain('const CONSENT = stackConsent(STACK_KIND);');
  });
});

describe('copy rules', () => {
  const all = JSON.stringify([STACK_REFUND, STACK_COPY, TESA_COPY, STACK_MESSAGES, STACK_BOXES, STACK_QUESTIONS, STACK_OFFERS, KINDS.map((k) => stackConsent(k))]);
  it('no banned words, no em dashes', () => {
    expect(STACK_COPY.addMoreQuestions).toContain(`${STACK_QUESTIONS.tesa.length} extra`);
    for (const bad of [/retatrutide/i, /genesis/i, /coming soon/i, /—/, /&mdash;/, /countdown/i, /hurry/i, /\bmuscle\b/i, /\bDr\./, /guarantee/i, /\bages? \d/i]) expect(all).not.toMatch(bad);
    for (const m of all.match(/.{0,4}FDA-approved/g) ?? []) expect(m).toBe('not FDA-approved');
  });
});

describe('page wiring', () => {
  const landing = read('../src/components/glp1/Glp1Landing.astro');
  const page = read('../src/pages/go/glp-super.astro');
  const mode = read('../src/lib/siteMode.ts');
  const config = read('../astro.config.mjs');
  it('flag is off and previews with PUBLIC_SHOW_GLP_STACKS=1', () => {
    expect(mode).toContain('const GLP_STACKS_APPROVED = false;');
    expect(mode).toMatch(/export const SHOW_GLP_STACKS = .*PUBLIC_SHOW_GLP_STACKS === '1'/);
  });
  it('super page redirects when off and reuses the landing', () => {
    expect(page).toContain("if (!SHOW_GLP_STACKS) return Astro.redirect('/go/glp-1');");
    expect(page).toContain('<Glp1Landing stack="super" />');
  });
  it('super page is noindex,nofollow, out of the sitemap, and linked from nowhere', () => {
    expect(landing).toContain("'noindex,nofollow'");
    expect(config).toMatch(/glp-super/);
    for (const f of ['../src/components/Navbar.astro', '../src/components/Footer.astro', '../src/pages/index.astro', '../src/scripts/link-maker.ts', '../src/pages/go/glp-1.astro', '../src/pages/go/push-patch.astro']) {
      expect(read(f), f).not.toContain('glp-super');
    }
    expect(landing).not.toMatch(/href="\/go\/glp-super/);
  });
  it('the add-on box starts unchecked and is labelled', () => {
    expect(landing).toMatch(/<input type="checkbox" id="g1-tesa" aria-describedby="[^"]+" \/>/);
    expect(landing).toMatch(/id="g1-add-total"[^>]*aria-live="polite"/);
  });
  it('tells people already on our GLP, or our Push Patch, to write first', () => {
    expect(STACK_COPY.already).toBe('Already getting a GLP from us? Write to support@my4mlife.com before you order, so you don’t get two.');
    expect(STACK_COPY.superAlready).toMatch(/GLP from us, or Push Patches on auto-ship\? Write to support@my4mlife\.com before you order/);
    expect(landing).toContain('{SC.already}');
    expect(landing).toContain('{SC.superAlready}');
    expect(STACK_COPY.whenLead).toContain('The patch set ships separately and may arrive on a different day.');
  });
  it('an expired link has its own message', () => {
    expect(STACK_MESSAGES[410]).toMatch(/link has expired/);
    expect(landing).toContain('[400, 410, 503]');
  });
  it('a failed stack-only question sends no event, so a fail always means a GLP question', () => {
    const script = landing.slice(landing.indexOf('<script>\n'));
    const fails = script.split('\n').filter((l) => l.includes('screen_fail'));
    expect(fails).toHaveLength(2); // the GLP stop on the page, and the plain GLP 403
    for (const l of fails) expect(l).not.toMatch(/showFit|skuId: body\.skuId/);
  });
  it('failed tesamorelin answers are kept in sessionStorage, never in an address', () => {
    expect(landing).toContain("sessionStorage.setItem('g1-declined'");
    expect(landing).toContain("sessionStorage.removeItem('g1-declined')");
    expect(landing).toContain('href="/go/glp-1">{SC.fitSuperGo}');
    // recorded before the GLP stop, so failing both kinds keeps it too
    expect(landing.indexOf('setDeclined(declinedAddOn(a))')).toBeLessThan(landing.indexOf('const bad = failedKnockouts(a)'));
  });
  it('old tesamorelin copy changes with the same flag', () => {
    for (const [f, key] of [['rx/gh-peptide/questionnaire', 'rxCard'], ['solutions/peptides', 'listItem'], ['index', 'home'], ['men', 'doors'], ['women', 'doors'], ['rx/gh-peptide', 'rxTitle'], ['rx/gh-peptide', 'rxDescription'], ['consult', 'consultLabel']]) {
      expect(read(`../src/pages/${f}.astro`), f).toMatch(new RegExp(`SHOW_GLP_STACKS \\? TESA_COPY\\.${key} :`));
    }
  });
  it('thank-you page and refund policy speak about stacks only behind the flag', () => {
    const ty = read('../src/pages/go/glp-1/thank-you.astro'), rp = read('../src/pages/refund-policy.astro');
    expect(ty).toMatch(/\{SHOW_GLP_STACKS && <script is:inline define:vars/);
    expect(ty).toContain('STACK_SKUS');
    expect(rp).toMatch(/SHOW_GLP_STACKS && .* \? \[t, STACK_REFUND\] : \[t\]/);
  });
});
