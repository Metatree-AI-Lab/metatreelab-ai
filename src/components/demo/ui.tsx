import { currencies, splitPrices } from '../../lib/prices';
import { createContext, useContext, type ReactNode } from 'react';
import type { Locale } from '../../config/site';
import { translate } from './text';

export const Lang = createContext<Locale>('en');
export function useLang() {
  const lang = useContext(Lang);
  return { lang, t: translate(lang) };
}

export function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="dm-card">
      <header className="dm-bar"><h3>{title}</h3>{action}</header>
      {children}
    </section>
  );
}
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="dm-facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
export function Badge({ good, children }: { good?: boolean; children: ReactNode }) {
  return <span className={'dm-badge' + (good ? ' dm-good' : '')}>{children}</span>;
}

export type Column<Row> = { name: string; cell: (row: Row) => ReactNode; number?: boolean };
/** A table on wide screens; each row becomes a labelled block on phones. */
export function Table<Row extends { id: string }>({ label, columns, rows }: { label: string; columns: Column<Row>[]; rows: Row[] }) {
  return (
    <table className="dm-table" aria-label={label}>
      <thead><tr>{columns.map(c => <th key={c.name} scope="col" className={c.number ? 'dm-num' : undefined}>{c.name}</th>)}</tr></thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.id}>
            {columns.map(c => <td key={c.name} data-name={c.name} className={c.number ? 'dm-num' : undefined}><span>{c.cell(row)}</span></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Text with prices in it. The visitor sees the currency they chose. */
export const PriceText = ({ text }: { text: string }) => <>{splitPrices(text).map((part, i) => typeof part === 'string' ? part
  : <span key={i} className="cur">{currencies.map(({ id }) => <span key={id} data-cur={id}>{part[id]}</span>)}</span>)}</>;
