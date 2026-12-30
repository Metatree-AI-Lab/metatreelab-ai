import assert from 'node:assert/strict';
import { test } from 'node:test';
import { modelsOf, chatModels, startWith, type AiModel, type AiOwn } from './ai.ts';

const text = (id: string): AiModel => ({ id, name: id, kind: 'text', from: 'plus' });
const models = [text('new'), text('spare'), text('too-high'), { ...text('picture'), kind: 'image' as const }];
const own = { models: ['new', 'spare', 'picture'], defaultModel: 'new', olderModels: [text('old')] } as unknown as AiOwn;
const ids = (before: string) => chatModels(own, models, before).map(model => model.id);

test('a model that is no longer offered is listed only for whoever used it last', () => {
  assert.deepEqual(ids(''), ['new', 'spare']);
  assert.deepEqual(ids('spare'), ['new', 'spare']);
  assert.deepEqual(ids('old'), ['new', 'spare', 'old']);
});
test('the last choice stays, anything else starts with the default', () => {
  assert.equal(startWith(own, chatModels(own, models, 'old'), 'old'), 'old');
  assert.equal(startWith(own, chatModels(own, models, 'spare'), 'spare'), 'spare');
  assert.equal(startWith(own, chatModels(own, models, 'gone'), 'gone'), 'new');
  assert.equal(startWith({ ...own, defaultModel: undefined, olderModels: undefined }, chatModels(own, models, ''), ''), 'new');
  assert.equal(startWith(own, [], 'new'), '');
});

test('a missing model tier never grants every plan access', () => {
  const plans = [{ id: 'plus' }, { id: 'pro' }] as const;
  const offered: AiModel[] = [{ ...text('higher'), from: 'pro' }, { ...text('absent'), from: 'max' }];
  assert.deepEqual(modelsOf('plus', [...plans], offered), []);
  assert.deepEqual(modelsOf('pro', [...plans], offered), [offered[0]]);
});
