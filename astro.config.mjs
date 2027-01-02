// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import { readdir, readFile, rm } from 'node:fs/promises';
import { LEGAL_VERSION } from './src/data/legal-version.mjs';
import { LEGAL_EFFECTIVE, PORTAL_IN_PRODUCTION } from './src/config/switches.mjs';

/** @param {string[]} paths */
const both = paths => paths.flatMap(path => [path, 'zh/' + path]);
const portalPaths = both(['services/enterprise/portal/']);
const legalPaths = both(['services/enterprise/terms/', 'privacy/']);
// Reached from an order link or email only; the page itself is noindex.
const unlistedPaths = both(['services/enterprise/checkout/']);
const hiddenPaths = [...(PORTAL_IN_PRODUCTION ? [] : portalPaths), ...(LEGAL_EFFECTIVE ? [] : legalPaths)];

/** @returns {import('astro').AstroIntegration} */
function launchSwitches() {
  return {
    name: 'launch-switches',
    hooks: {
      'astro:config:setup': ({ command }) => {
        if (command !== 'build') return;
        if (LEGAL_EFFECTIVE && !/^\d{4}-\d{2}-\d{2}$/.test(LEGAL_EFFECTIVE)) throw new Error('LEGAL_EFFECTIVE must be a date like 2027-02-01');
        if (PORTAL_IN_PRODUCTION && !LEGAL_EFFECTIVE) throw new Error('PORTAL_IN_PRODUCTION needs LEGAL_EFFECTIVE: customers agree to the terms when they register and pay, so the terms must be published');
      },
      'astro:build:done': async ({ dir, logger }) => {
        // The consent checkbox links here, so these pages must show the version it sends.
        for (const path of LEGAL_EFFECTIVE ? legalPaths : [])
          if (!(await readFile(new URL(path + 'index.html', dir), 'utf8')).includes(LEGAL_VERSION)) throw new Error(`${path} does not show version ${LEGAL_VERSION}`);
        if (!hiddenPaths.length) return;
        const files = (await readdir(dir, { recursive: true })).filter(name => /\.(html|js|css)$/.test(name));
        /** @param {string} file */
        const isHidden = file => hiddenPaths.some(path => file === path + 'index.html');
        const pages = files.filter(isHidden);
        if (pages.length !== hiddenPaths.length) throw new Error('Pages to leave out were not found in the build');
        const assets = await readdir(new URL('_astro/', dir));
        // Everything in _astro that these files need, including what their scripts load later.
        /** @param {string[]} start */
        const needed = async start => {
          /** @type {Set<string>} */
          const found = new Set();
          const queue = [...start];
          for (const file of queue) {
            const text = await readFile(new URL(file, dir), 'utf8');
            for (const asset of assets) {
              if (found.has(asset) || !text.includes(asset)) continue;
              found.add(asset);
              if (/\.(js|css)$/.test(asset)) queue.push('_astro/' + asset);
            }
          }
          return found;
        };
        const own = await needed(pages);
        const shared = await needed(files.filter(file => !isHidden(file) && !file.startsWith('_astro/')));
        for (const path of hiddenPaths) await rm(new URL(path, dir), { recursive: true });
        const removed = [...own].filter(asset => !shared.has(asset));
        for (const asset of removed) await rm(new URL('_astro/' + asset, dir));
        // The public walkthroughs share the portal's cards, which must never bring its sign-in or requests along.
        for (const asset of PORTAL_IN_PRODUCTION ? [] : shared) {
          if (asset.endsWith('.js') && /\/business\/|accessToken|Bearer /.test(await readFile(new URL('_astro/' + asset, dir), 'utf8')))
            throw new Error(`Portal request code is in a public file: ${asset}`);
        }
        logger.info(`Left out of this build: ${hiddenPaths.join(', ')} and ${removed.length} files only they used`);
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://metatreelab.ai',

  integrations: [
    react(),
    launchSwitches(),
    sitemap({
      filter: page => ![...hiddenPaths, ...unlistedPaths].some(path => new URL(page).pathname === '/' + path),
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en',
          zh: 'zh-CN',
        },
      },
    }),
  ],

  // Bilingual routing: English (default, no prefix) + Chinese (/zh prefix)
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh'],
    routing: {
      prefixDefaultLocale: false,
    },
  },

  // Build output to dist/ for GitHub Pages
  output: 'static',

  // Tailwind CSS v4 via Vite plugin (CSS-first config)
  vite: {
    // Imported only when a QR code is shown, so the dev server would not find it in time.
    optimizeDeps: { include: ['qrcode'] },
    plugins: [tailwindcss()],
  },

  // Server-side build options
  build: {
    // Inline small assets under 4kB as data URIs
    inlineStylesheets: 'auto',
  },

  // SEO / sitemap handled in layout via <link rel="alternate">
  trailingSlash: 'always',

  redirects: {
    '/showcase/landiq-pitch': '/services/property/',
    '/zh/showcase/landiq-pitch': '/zh/services/property/',
    '/enterprise-brain': '/playbooks/ai-marketing/',
    '/zh/enterprise-brain': '/zh/playbooks/ai-marketing/',
  },
});
