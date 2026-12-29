import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aboutModel, groupModels, roughly, timesFor } from './ai-models.ts';

const text = (id: string) => ({ id, kind: 'text' });
test('new versions of known models are described without a change here', () => {
  for (const [id, group] of [['claude-opus-5-6', 'deep'], ['claude-fable-5-2', 'deep'], ['gpt-6.3-astra', 'deep'], ['claude-sonnet-5-6', 'daily'], ['gpt-6.2-sol', 'daily'], ['claude-haiku-5-5', 'fast'], ['gpt-6-luna', 'fast'], ['something-new', 'daily']])
    assert.equal(aboutModel(text(id)).group, group, id);
  assert.equal(aboutModel({ id: 'gpt-image-2', kind: 'image' }).group, 'image');
});
test('groups without models are left out and the order of the server stays', () => {
  const groups = groupModels([text('claude-opus-5-6'), text('gpt-6-luna'), text('gpt-6.3-astra')]);
  assert.deepEqual(groups.map(group => [group.id, group.models.map(model => model.id)]), [['deep', ['claude-opus-5-6', 'gpt-6.3-astra']], ['fast', ['gpt-6-luna']]]);
});
test('estimates never promise more than the credits allow', () => {
  assert.equal(timesFor(400_000, 9500), 42);
  assert.equal(timesFor(8_000_000, 19_000), 420);
  assert.equal(timesFor(18_000_000, 475), 37_000);
  assert.equal(timesFor(1000, 400), 2);
  assert.equal(roughly(19_000), 19_000);
  assert.equal(roughly(4753), 4800);
});
