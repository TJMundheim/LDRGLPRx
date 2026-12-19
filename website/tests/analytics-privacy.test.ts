import { readdirSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

// Health answers never go to analytics. PostHog has no BAA with us.
const root = new URL('../src/', import.meta.url);
const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => /\.(astro|ts|js|mjs)$/.test(f) && !/\.test\.ts$/.test(f));
const read = (f: string) => readFileSync(new URL(f, root), 'utf8');

/** Argument text after the event name of every call that sends a *screen_fail event (balanced parens). */
function screenFailProps(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/\(\s*(['"`])[\w-]*screen_fail\1/g)) {
    let i = m.index! + m[0].length, depth = 1;
    const from = i;
    while (i < src.length && depth > 0) { if (src[i] === '(') depth++; else if (src[i] === ')') depth--; i++; }
    out.push(src.slice(from, i - 1).replace(/^\s*,/, '').trim());
  }
  return out;
}

describe('health answers stay out of analytics', () => {
  it('a screen_fail event carries skuId and nothing else', () => {
    const found = files.flatMap((f) => screenFailProps(read(f)).map((props) => ({ f, props })));
    expect(new Set(found.map((x) => x.f))).toEqual(new Set(['components/glp1/Glp1Landing.astro', 'components/push-patch/PushPatchLanding.astro']));
    for (const { f, props } of found) expect(props, f).toMatch(/^\{\s*skuId:[^,{}]+\}$/);
  });
  it('the check above catches an extra property', () => {
    expect(screenFailProps("track('lp_x_screen_fail', { skuId: a(), ids: bad });")).toEqual(['{ skuId: a(), ids: bad }']);
  });
  it('PostHog auto-records link clicks only', () => {
    const inits = files.flatMap((f) => [...read(f).matchAll(/posthog\.init\([^\n]*/g)].map((m) => m[0]));
    expect(inits).toHaveLength(1);
    expect(inits[0]).toContain("autocapture: { element_allowlist: ['a'] }");
  });
  it('session replay is off', () => {
    const line = read('layouts/BaseLayout.astro').match(/posthog\.init\([^\n]*/)![0];
    expect(line).toContain('disable_session_recording: true');
  });
  it('heatmaps are off: on the score buttons, where a person tapped is the answer', () => {
    const line = read('layouts/BaseLayout.astro').match(/posthog\.init\([^\n]*/)![0];
    expect(line).toContain('capture_heatmaps: false');
  });
  it('every event goes through the address filter, and the flags call, which skips it, is off', () => {
    const line = read('layouts/BaseLayout.astro').match(/posthog\.init\([^\n]*/)![0];
    expect(line).toContain('before_send: cleanEvent');
    expect(line).toContain('advanced_disable_flags: true');
  });
  it('intake and questionnaire events never say what a person chose or which treatment they asked for', () => {
    const rx = files.filter((f) => /^pages\/rx\/[^/]+\/questionnaire\.astro$/.test(f));
    expect(rx).toHaveLength(7);
    for (const f of rx) {
      const calls = [...read(f).matchAll(/(?:phCapture|posthog\.capture)\((['"])[^\n]*/g)].map((m) => m[0]);
      expect(calls.length, f).toBeGreaterThan(3);
      for (const c of calls) expect(c, f).not.toMatch(/category|PH_CAT/);
      expect(read(f), f).not.toMatch(/PH_CAT|props\.category/);
    }
    // firing at all would say the person ticked GLP-1
    expect(read('pages/consult.astro')).not.toContain('consult_glp_choice');
  });
  it('links built from a person\'s answers or email are not auto-recorded', () => {
    expect(read('pages/assessment.astro')).toContain('<section class="assess-results ph-no-capture" id="results-section"');
    expect(read('pages/welcome-protege.astro')).toMatch(/id="open-app-link" class="[^"]*ph-no-capture/);
  });
  it('both order windows are off limits to click and replay capture, whatever the stack flag says', () => {
    expect(read('components/glp1/Glp1Landing.astro')).toContain('<dialog class="g1-modal ph-no-capture" id="g1-dlg"');
    expect(read('components/push-patch/PushPatchLanding.astro')).toContain('<dialog class="pp-modal ph-no-capture" id="pp-screen"');
  });
});

/** The filter exactly as the page runs it. */
const block = (html: string) => html.match(/\/\/ address-filter:start[\s\S]*?\/\/ address-filter:end/)![0].replace(/^[ \t]+/gm, '');
const cleanEvent = new Function(block(read('layouts/BaseLayout.astro')) + '\nreturn cleanEvent;')() as (e: any) => any;

describe('address filter', () => {
  const dirty = 'https://www.my4mlife.com/consult?lane=weight-loss&sex=female&email=jane%40x.com&org=acme&fam=abc-1&gclid=G1&utm_source=email&utm_campaign=glp1-abandoned&ref=ROBIN-1&src=talk-austin#audit=abc';
  const clean = 'https://www.my4mlife.com/consult?utm_source=email&utm_campaign=glp1-abandoned&ref=ROBIN-1&src=talk-austin';
  const props = (p: object) => cleanEvent({ event: 'x', properties: p }).properties;

  it('keeps campaign tags only, on every address, whatever the property is called', () => {
    const at = new Date();
    const out = cleanEvent({
      event: '$pageview', uuid: 'u', timestamp: at,
      properties: { token: 't', distinct_id: 'd', n: 3, none: null, $referrer: dirty, $current_url: dirty, $session_entry_url: dirty, $pathname: '/consult?lane=x#y', $brand_new_url: dirty, $set: { $current_url: dirty }, $set_once: { $initial_current_url: dirty } },
      $set: { $current_url: dirty }, $set_once: { $initial_referrer: dirty },
    });
    expect(out).toEqual({
      event: '$pageview', uuid: 'u', timestamp: at,
      properties: { token: 't', distinct_id: 'd', n: 3, none: null, $referrer: clean, $current_url: clean, $session_entry_url: clean, $pathname: '/consult', $brand_new_url: clean, $set: { $current_url: clean }, $set_once: { $initial_current_url: clean } },
      $set: { $current_url: clean }, $set_once: { $initial_referrer: clean },
    });
  });
  it('drops a campaign tag whose value is not a plain tag, in the address and as its own property', () => {
    expect(props({ $current_url: 'https://a.com/?utm_source=jane%40x.com&ref=jane%40x.com&src=push-patch-buyer&src=jane' })).toEqual({ $current_url: 'https://a.com/' });
    expect(props({ utm_source: 'jane@x.com', $initial_utm_source: 'jane@x.com', $session_entry_utm_medium: 'a b', utm_campaign: 'welcome' })).toEqual({ utm_campaign: 'welcome' });
    expect(props({ gclid: '1', $initial_fbclid: '2', $session_entry_msclkid: '3', ph_keyword: 'lose weight' })).toEqual({});
  });
  it('cleans the record of a clicked link', () => {
    const chain = 'a.btn:attr__href="https://app.my4mlife.com/?new=1&email=jane%40x.com"href="/consult?lane=glp"nth-child="2"text="Ready to start?";div:attr__data-to="/assessment?sex=female"';
    expect(props({ $elements_chain: chain }).$elements_chain).toBe('a.btn:attr__href="https://app.my4mlife.com/"href="/consult"nth-child="2"text="Ready to start?";div:attr__data-to="/assessment"');
    expect(props({ $elements: [{ attr__href: '?lane=glp', $el_text: 'Why us?' }], to: 'mailto:jane@x.com', call: 'tel:+12025550143' })).toEqual({ $elements: [{ attr__href: '', $el_text: 'Why us?' }], to: 'mailto:', call: 'tel:' });
  });
  it('leaves ordinary values alone', () => {
    const p = { title: 'Is it safe? | My4MLife', $referrer: '$direct', $raw_user_agent: 'Mozilla/5.0 (Macintosh) Chrome/141.0', $screen_width: 402, ok: true, $timezone: 'America/Chicago' };
    expect(props(p)).toEqual(p);
  });
  it('sends nothing when the filter fails', () => {
    const loop: any = {}; loop.self = loop;
    expect(cleanEvent({ event: 'x', properties: loop })).toBeNull();
    expect(cleanEvent({ event: 'x', get properties() { throw new Error('boom'); } })).toBeNull();
    expect(cleanEvent(null)).toBeNull();
  });
});
