// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { SHOW_PULLUP, SHOW_HERITAGE, SHOW_STEPHANIE } from './src/lib/siteMode.ts';

// Hidden walkthrough copy (scripts/build-walkthrough.sh): served under /walkthrough/, built into its own out dir.
const WALKTHROUGH = process.env.WALKTHROUGH_BUILD === '1';
const OUT_DIR = WALKTHROUGH ? (process.env.WALKTHROUGH_OUT_DIR || './dist-walkthrough-build') : './dist';

// True when the built page carries a robots noindex meta. Unreadable file => keep the page.
const isNoindex = (page) => {
  try {
    const path = new URL(page).pathname.replace(/^\/walkthrough/, '').replace(/\/+$/, '');
    const html = readFileSync(`${OUT_DIR}${path}/index.html`, 'utf8');
    return /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html) ||
      /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html);
  } catch { return false; }
};

export default defineConfig({
  site: 'https://www.my4mlife.com',
  ...(WALKTHROUGH ? { base: '/walkthrough', outDir: process.env.WALKTHROUGH_OUT_DIR || './dist-walkthrough-build' } : {}),
  output: 'static',
  trailingSlash: 'ignore',
  redirects: {
    '/products/cohort-workbook': '/products/logbook',
    // Printed in the Logbook (my4mlife.com/book); printed copies can't change (30-day review 2026-12-28).
    '/book': '/products/begin-with-the-end-in-mind',
  },
  integrations: [
    sitemap({
      // Unlinked direct-buy questionnaires stay out of search (audit 2026-11-01).
      // /go/glp-super is unlisted: sent by link only, never in search (or a redirect while SHOW_GLP_STACKS is false).
      // /pullup is hidden (redirects) while SHOW_PULLUP is false (see src/lib/siteMode.ts).
      filter: (page) =>
        !/\/reorder\/?$/.test(page) && !/\/link-maker\/?$/.test(page) && !/\/ambassadors\/?$/.test(page) &&
        !/\/go\/glp-super\/?$/.test(page) &&
        !/\/rx\/[^/]+\/questionnaire\/?$/.test(page) && (SHOW_PULLUP || !/\/pullup\/?$/.test(page)) &&
        (SHOW_HERITAGE || !/\/heritage\/?$/.test(page)) &&
        (SHOW_STEPHANIE || !/\/stephanie\/?$/.test(page)) &&
        !isNoindex(page),
    }),
  ],
});
