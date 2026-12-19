import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

// The app shows health data and PostHog has no BAA with us.
const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');
const website = readFileSync(resolve(__dirname, '../../../../website/src/layouts/BaseLayout.astro'), 'utf8');

/** The filter exactly as the page runs it. */
const block = (html: string) => html.match(/\/\/ address-filter:start[\s\S]*?\/\/ address-filter:end/)![0].replace(/^[ \t]+/gm, '');
const cleanEvent = new Function(block(html) + '\nreturn cleanEvent;')() as (e: any) => any;

describe('app analytics setup', () => {
  it('click capture, replay, heatmaps and the flags call are off, and every event goes through the filter', () => {
    const init = html.match(/posthog\.init\('phc_[\s\S]*?\}\);/)![0];
    for (const s of ['autocapture: false', 'disable_session_recording: true', 'capture_heatmaps: false', 'advanced_disable_flags: true', 'before_send: cleanEvent']) expect(init).toContain(s);
  });
  it('uses the same filter as the website', () => {
    expect(block(html)).toBe(block(website)); // the website suite tests the filter in full
  });
  it('never sends the email or assessment answers from the sign-in address', () => {
    const url = 'https://app.my4mlife.com/?new=1&email=test%40example.com&audit=abc#audit=xyz';
    expect(cleanEvent({ event: '$pageview', properties: { $current_url: url, $referrer: url }, $set_once: { $initial_current_url: url } })).toEqual({
      event: '$pageview', properties: { $current_url: 'https://app.my4mlife.com/', $referrer: 'https://app.my4mlife.com/' }, $set_once: { $initial_current_url: 'https://app.my4mlife.com/' },
    });
  });
});
