import assert from 'node:assert/strict';
import test from 'node:test';
import { HIDDIFY_MIXED_PORT, hiddifyCommands, hiddifyDownloads } from './hiddify.ts';
import { hiddifyGuideCopy } from './hiddify-guide.ts';

test('hiddify downloads preserve all four platforms', () => {
  const ids = hiddifyDownloads.map(d => d.id).sort();
  assert.deepEqual(ids, ['android', 'ios', 'mac', 'windows']);
  assert.equal(HIDDIFY_MIXED_PORT, 12334);
  assert.equal(hiddifyCommands.macGatekeeper, 'xattr -cr /Applications/Hiddify.app');
  assert.match(hiddifyCommands.unixSession, /127\.0\.0\.1:12334/);
  assert.match(hiddifyCommands.pwshSet, /127\.0\.0\.1:12334/);
  assert.match(hiddifyCommands.cmdSet, /127\.0\.0\.1:12334/);
});

test('English Hiddify guide has zero Chinese characters and no forbidden brand names', () => {
  const serialized = JSON.stringify(hiddifyGuideCopy.en);
  assert.equal(/[\u4e00-\u9fff]/.test(serialized), false, 'English guide must not contain Chinese characters');
  assert.equal(/jiangren|jr academy|aws|amazon/i.test(serialized), false, 'English guide must not expose JR or AWS');
  assert.match(serialized, /Singapore, Japan, South Korea and Australia/);
  assert.match(serialized, /50 GB/);
  assert.match(serialized, /no per-person traffic cap/i);
  assert.match(serialized, /xattr -cr \/Applications\/Hiddify\.app/);
  assert.match(serialized, /Claude Code/);
  assert.match(serialized, /OpenCode/);
  assert.match(serialized, /Codex/);
  assert.match(serialized, /12334/);
});

test('Chinese Hiddify guide includes all 4 countries, macOS fix, terminal proxy, and no forbidden brand names', () => {
  const serialized = JSON.stringify(hiddifyGuideCopy.zh);
  assert.equal(/匠人|jiangren|aws|amazon/i.test(serialized), false, 'Chinese guide must not expose JR or AWS');
  assert.match(serialized, /新加坡、日本、韩国、澳洲/);
  assert.match(serialized, /xattr -cr \/Applications\/Hiddify\.app/);
  assert.match(serialized, /Claude Code/);
  assert.match(serialized, /OpenCode/);
  assert.match(serialized, /Codex/);
  assert.match(serialized, /12334/);
  assert.match(serialized, /50 GB/);
  assert.match(serialized, /不设单人流量上限/);
});

test('EN and ZH guides have identical structural parity', () => {
  const { en, zh } = hiddifyGuideCopy;
  assert.equal(en.sections.length, zh.sections.length);
  assert.equal(en.module1.platforms.length, 4);
  assert.equal(zh.module1.platforms.length, 4);
  assert.equal(en.module1.importSteps.length, zh.module1.importSteps.length);
  assert.equal(en.module2.items.length, zh.module2.items.length);
  assert.equal(en.module3.methodB.shells.length, 3);
  assert.equal(zh.module3.methodB.shells.length, 3);
  assert.equal(en.module3.checks.length, 2);
  assert.equal(zh.module3.checks.length, 2);
  assert.equal(en.module4.prepItems.length, 3);
  assert.equal(zh.module4.prepItems.length, 3);
  assert.equal(en.module4.troubleshootSteps.length, 5);
  assert.equal(zh.module4.troubleshootSteps.length, 5);
});
