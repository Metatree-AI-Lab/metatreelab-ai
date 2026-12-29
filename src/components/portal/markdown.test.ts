import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

// Node cannot load .tsx, so the component is compiled here and its React imports are given full addresses.
const { outputText } = ts.transpileModule(readFileSync(new URL('./Markdown.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const code = outputText.replace(/from (["'])(react[^"']*)\1/g, (_, _quote, name) => `from ${JSON.stringify(import.meta.resolve(name))}`);
const { default: Markdown } = await import('data:text/javascript,' + encodeURIComponent(code)) as { default: ComponentType<{ text: string }> };
const html = (text: string) => renderToStaticMarkup(createElement(Markdown, { text })).replace(/^<div class="mp-md">|<\/div>$/g, '');

test('headings, lists, tables and code leave no marks behind', () => {
  assert.equal(html('## Plan\n\n**Now** and `a**b`'), '<h3>Plan</h3><p><strong>Now</strong> and <code>a**b</code></p>');
  assert.equal(html('- one\n- two\n\n1. first\n2. second'), '<ul><li>one</li><li>two</li></ul><ol><li>first</li><li>second</li></ol>');
  const table = html('| Name | Hours |\n|---|---|\n| Ann | 3 |');
  assert.match(table, /<th scope="col">Name<\/th>/);
  assert.match(table, /<td>3<\/td>/);
  assert.doesNotMatch(table, /\||---/);
  assert.equal(html('```js\nconst a = "**";'), '<pre><code>const a = &quot;**&quot;;</code></pre>');
});

test('an answer cannot bring in HTML, scripts or pictures from elsewhere', () => {
  assert.equal(html('<img src=x onerror=alert(1)>'), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  assert.equal(html('[open](javascript:alert(1))').includes('href'), false);
  assert.equal(html('![chart](https://other.example/a.png)').includes('<img'), false);
  assert.match(html('[site](https://other.example/)'), /rel="noopener noreferrer nofollow"/);
});

test('half an answer still shows, and odd text always ends', () => {
  for (const text of ['**half', '| a |', '- ', '>', '1. a\n   - b\n\n     c', '[x](', '```', '***', '_a_b_', '* * *', '  - deep\n- flat\n1. n'])
    assert.equal(typeof html(text), 'string', text);
});
