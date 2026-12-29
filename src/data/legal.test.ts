import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { LEGAL_VERSION } from './legal-version.mjs';
import { privacy, terms } from './legal.ts';

test('both languages of the terms and the privacy policy say the same things in the same order', () => {
  for (const page of [terms, privacy]) {
    const shape = (lang: 'zh' | 'en') => page[lang].sections.map(({ id, body }) => [id, body.map(part => (typeof part === 'string' ? 0 : part.length))]);
    assert.deepEqual(shape('zh'), shape('en'));
    assert.doesNotMatch(JSON.stringify(page), /undefined|NaN/);
  }
});

test('a change of the text comes with a new version', () => {
  const text = createHash('sha256').update(JSON.stringify([terms, privacy])).digest('hex').slice(0, 16);
  // Customers agreed to exactly this text. After a change, set LEGAL_VERSION to the new date and update both values here.
  assert.deepEqual([LEGAL_VERSION, text], ['2026-12-29.2', 'c9c1e7831293141b']);
});
