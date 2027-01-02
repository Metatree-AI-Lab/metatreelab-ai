import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Locale } from '../../config/site';
import { money, translate, type T } from './text';

export const Lang = createContext<Locale>('en');
export function useLang() {
  const lang = useContext(Lang);
  return { lang, t: translate(lang) };
}

export function Card({ title, children, wide, action, id }: { title: string; children: ReactNode; wide?: boolean; action?: ReactNode; id?: string }) {
  return (
    <section id={id} className={'mp-card' + (wide ? ' mp-wide' : '')}>
      <header className="mp-bar"><h2>{title}</h2>{action}</header>
      {children}
    </section>
  );
}
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="mp-facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
export function None() {
  const { t } = useLang();
  return <span className="mp-none">{t('暂无', 'Not available')}</span>;
}
export function Badge({ good, children }: { good?: boolean; children: ReactNode }) {
  return <span className={'mp-badge' + (good ? ' mp-good' : '')}>{children}</span>;
}

export type Column<Row> = { name: string; cell: (row: Row) => ReactNode; number?: boolean };
/** A table on wide screens; each row becomes a labelled block on phones. */
export function Table<Row>({ label, columns, rows, id }: { label: string; columns: Column<Row>[]; rows: Row[]; id: (row: Row) => string }) {
  return (
    <table className="mp-table" aria-label={label}>
      <thead><tr>{columns.map(c => <th key={c.name} scope="col" className={c.number ? 'mp-num' : undefined}>{c.name}</th>)}</tr></thead>
      <tbody>
        {rows.map(row => (
          <tr key={id(row)}>
            {columns.map(c => <td key={c.name} data-name={c.name} className={c.number ? 'mp-num' : undefined}><span>{c.cell(row)}</span></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What is missing before a purchase. The server checks the balance again before it charges. */
export function Shortage({ need, balance, topUp }: { need: number; balance: number; topUp: () => void }) {
  const { t } = useLang();
  if (balance >= need) return null;
  return (
    <p className="mp-warn">
      {t(`需要 ${money(need)}，现有余额 ${money(balance)}，还差 ${money(need - balance)}。`, `This needs ${money(need)}. Your balance is ${money(balance)}, so ${money(need - balance)} is missing.`)}{' '}
      <button type="button" className="mp-link" onClick={topUp}>{t('去充值', 'Top up')} →</button>
    </p>
  );
}

/** Puts back the label of the button that was used last, so only one on the page says "Copied". */
let putBack = () => {};
export function Copy({ text, label, className = 'mp-button' }: { text: string; label: string; className?: string }) {
  const { t } = useLang();
  const [result, setResult] = useState('');
  return <button type="button" className={className} onClick={async () => {
    let said: string;
    try { await navigator.clipboard.writeText(text); said = t('已复制', 'Copied'); }
    catch { said = t('没有复制成功，请手动选中', 'Could not copy. Please select the text'); }
    putBack();
    setResult(said);
    const timer = setTimeout(() => setResult(''), 2000);
    putBack = () => { clearTimeout(timer); setResult(''); };
  }}><span aria-live="polite">{result || label}</span></button>;
}

export type Question = { title: string; body: ReactNode; action: string; other?: string; /** Must be ticked first. */ agree?: ReactNode };
export function useConfirm() {
  const { t } = useLang();
  const [question, setQuestion] = useState<Question>();
  const [agreed, setAgreed] = useState(false);
  const answer = useRef<(yes: boolean | 'other') => void>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (question) dialog.current?.showModal(); }, [question]);
  const settle = (yes: boolean | 'other') => {
    answer.current?.(yes);
    answer.current = undefined;
    // Closed before it goes, so the keyboard returns to the button that asked.
    dialog.current?.close();
    setQuestion(undefined);
  };
  return {
    ask: (next: Question) => new Promise<boolean | 'other'>(resolve => { answer.current = resolve; setAgreed(false); setQuestion(next); }),
    dialog: question && (
      <dialog ref={dialog} className="mp-dialog" aria-labelledby="mp-question" onClose={() => settle(false)}>
        <h2 id="mp-question">{question.title}</h2>
        {typeof question.body === 'string' ? question.body && <p>{question.body}</p> : question.body}
        {question.agree && <label className="mp-check"><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /><span>{question.agree}</span></label>}
        <div className="mp-actions">
          <button type="button" className="mp-button" onClick={() => settle(false)}>{t('取消', 'Cancel')}</button>
          {question.other && <button type="button" className="mp-button" onClick={() => settle('other')}>{question.other}</button>}
          <button type="button" className="mp-button mp-main" disabled={Boolean(question.agree) && !agreed} onClick={() => settle(true)}>{question.action}</button>
        </div>
      </dialog>
    ),
  };
}

export const appleTerms = (t: T) => <>{t('我同意 ', 'I agree to the ')}<a className="mp-link" href="https://www.apple.com/legal/sla/" target="_blank" rel="noopener">{t('Apple macOS 许可协议', 'Apple macOS licence agreement')}</a>{t('，只把这台 Mac 用于软件开发和测试。', ' and will use this Mac only for software development and testing.')}</>;
