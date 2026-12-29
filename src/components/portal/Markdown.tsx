import { Fragment, type ReactNode } from 'react';

/**
 * The one place that shows text written by a model. It builds elements and never HTML, opens only web links, and does
 * not load pictures from elsewhere. Anything it does not know stays plain text.
 */
export default function Markdown({ text }: { text: string }) {
  return <div className="mp-md">{blocks(text.replace(/\r\n?/g, '\n').split('\n'))}</div>;
}

const FENCE = /^\s*(```+|~~~+)\s*([\w+-]*)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const ITEM = /^(\s*)(?:([-*+])|(\d{1,9})[.)])\s+(.*)$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>\s?/;
const DIVIDER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll('\\|', '|'));
const isTable = (lines: string[], i: number) => lines[i].includes('|') && i + 1 < lines.length && lines[i + 1].includes('-') && lines[i + 1].includes('|') && DIVIDER.test(lines[i + 1]);

export function blocks(lines: string[]): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  const add = (node: ReactNode) => out.push(<Fragment key={out.length}>{node}</Fragment>);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = FENCE.exec(line);
    if (fence) {
      const code: string[] = [];
      // A block that is still being written has no end yet.
      for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]);
      i++;
      add(<pre><code>{code.join('\n')}</code></pre>);
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const Tag = heading[1].length < 3 ? 'h3' : 'h4';
      add(<Tag>{inline(heading[2])}</Tag>);
      i++;
      continue;
    }
    if (RULE.test(line)) { add(<hr />); i++; continue; }
    if (QUOTE.test(line)) {
      const quote: string[] = [];
      for (; i < lines.length && QUOTE.test(lines[i]); i++) quote.push(lines[i].replace(QUOTE, ''));
      add(<blockquote>{blocks(quote)}</blockquote>);
      continue;
    }
    if (isTable(lines, i)) {
      const head = cells(line);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].includes('|'); i++) rows.push(cells(lines[i]));
      add(
        <div className="mp-md-table"><table>
          <thead><tr>{head.map((cell, n) => <th key={n} scope="col">{inline(cell)}</th>)}</tr></thead>
          <tbody>{rows.map((row, r) => <tr key={r}>{head.map((_, n) => <td key={n}>{inline(row[n] ?? '')}</td>)}</tr>)}</tbody>
        </table></div>,
      );
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const depth = item[1].length;
      const ordered = item[3] !== undefined;
      const items: string[][] = [];
      for (; i < lines.length; i++) {
        const next = ITEM.exec(lines[i]);
        if (next && next[1].length <= depth) {
          if (next[1].length < depth || (next[3] !== undefined) !== ordered) break;
          items.push([next[4]]);
        } else if (!lines[i].trim()) {
          const after = lines[i + 1] ?? '';
          const more = ITEM.exec(after);
          if (!/^\s{2,}\S/.test(after) && !(more && more[1].length === depth && (more[3] !== undefined) === ordered)) break;
          items.at(-1)!.push('');
        } else if (/^\s/.test(lines[i]) && lines[i].search(/\S/) > depth) items.at(-1)!.push(lines[i].slice(Math.min(lines[i].search(/\S/), depth + (ordered ? 3 : 2))));
        else break;
      }
      const List = ordered ? 'ol' : 'ul';
      add(<List start={ordered && item[3] !== '1' ? Number(item[3]) : undefined}>{items.map((lines, n) => <li key={n}>{lines.length === 1 ? inline(lines[0]) : blocks(lines)}</li>)}</List>);
      continue;
    }
    const words = [line];
    for (i++; i < lines.length && lines[i].trim() && !FENCE.test(lines[i]) && !HEADING.test(lines[i]) && !ITEM.test(lines[i]) && !QUOTE.test(lines[i]) && !RULE.test(lines[i]) && !isTable(lines, i); i++) words.push(lines[i]);
    add(<p>{words.map((part, n) => <Fragment key={n}>{n > 0 && <br />}{inline(part.trim())}</Fragment>)}</p>);
  }
  return out;
}

// Code first, so that marks inside it stay as they are.
const INLINE = /(`+)([^`]|[^`].*?[^`])\1(?!`)|!?\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)|\*\*(.+?)\*\*(?!\*)|(?<!\w)__(.+?)__(?!\w)|~~(.+?)~~|(?<![*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?!\*)|(?<!\w)_([^\s_](?:[^_]*[^\s_])?)_(?!\w)|\\([\\`*_{}[\]()#+\-.!|~>])/;
export function inline(text: string): ReactNode {
  const out: ReactNode[] = [];
  let rest = text;
  for (let found = INLINE.exec(rest); found; found = INLINE.exec(rest)) {
    const [all, , code, label, href, strong, strong2, gone, em, em2, escaped] = found;
    if (found.index) out.push(rest.slice(0, found.index));
    out.push(
      code !== undefined ? <code>{code.trim()}</code>
        : href !== undefined ? (/^https?:\/\//i.test(href) ? <a className="mp-link" href={href} target="_blank" rel="noopener noreferrer nofollow">{inline(label || href)}</a> : label)
        : strong ?? strong2 ? <strong>{inline((strong ?? strong2)!)}</strong>
        : gone ? <del>{inline(gone)}</del>
        : em ?? em2 ? <em>{inline((em ?? em2)!)}</em>
        : escaped,
    );
    rest = rest.slice(found.index + all.length);
  }
  if (rest) out.push(rest);
  return out.map((node, n) => <Fragment key={n}>{node}</Fragment>);
}
