/**
 * The home screen icons and the iPhone launch pictures, from public/favicon.svg.
 * Run via: `node scripts/render-app-icons.mjs`. Output is committed to the repo.
 */
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { splashSizes } from '../src/data/splash.ts';

const mark = readFileSync('public/favicon.svg', 'utf8').replace(/<svg[^>]*>|<\/svg>/g, '');
/** The mark in the middle of a black picture, `part` of its width. */
function render(name, width, height, part) {
  const size = width * part;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#000"/><svg x="${(width - size) / 2}" y="${(height - size) / 2}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">${mark}</svg></svg>`;
  const png = new Resvg(svg).render().asPng();
  writeFileSync(`public/app/${name}.png`, png);
  console.log(`✓ ${name} ${width}×${height} (${png.byteLength.toLocaleString()} bytes)`);
}
mkdirSync('public/app', { recursive: true });
render('apple-touch-icon', 180, 180, 0.66);
render('icon-192', 192, 192, 0.66);
render('icon-512', 512, 512, 0.66);
// Android cuts this one to a circle, so the mark stays inside the safe middle.
render('icon-maskable-512', 512, 512, 0.52);
for (const [width, height, ratio] of splashSizes) render(`splash-${width * ratio}x${height * ratio}`, width * ratio, height * ratio, 0.26);
