import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { makerOf, makers, makersOf, markOf } from './makers.ts';

test('every model on offer gets the mark of its own maker', () => {
  const maker = (id: string) => makerOf(id)?.id;
  assert.deepEqual(['claude-opus-5-6', 'gpt-6.3-astra', 'gpt-image-2', 'minimax-m3', 'doubao-seed-2-1-pro-260915'].map(maker), ['claude', 'openai', 'openai', 'minimax', 'doubao']);
  assert.equal(maker('someone-else-1'), undefined);
  assert.deepEqual(makersOf([{ id: 'gpt-6-sol' }, { id: 'claude-haiku-5-5' }]).map(one => one.id), ['claude', 'openai']);
});
test('every mark is there', () => {
  for (const maker of makers) assert.ok(existsSync('public' + markOf(maker)), maker.id);
});
