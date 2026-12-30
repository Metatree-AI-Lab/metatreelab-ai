import type { BalancePage, Entry } from './api';

export type Group = 'all' | 'vpn' | 'mac' | 'ai' | 'proxy-pay';

const pad = (value: number) => String(value).padStart(2, '0');
/** Months follow the visitor's own time zone, the same one used for every time on screen. */
export function monthOf(at: string | Date) {
  const date = new Date(at);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}
/** The current month first, then the ones before it. */
export function recentMonths(count: number, now = new Date()) {
  return Array.from({ length: count }, (_, i) => monthOf(new Date(now.getFullYear(), now.getMonth() - i, 1)));
}

/** Charges and the charges that were returned. Top-ups, corrections by hand and kinds not known here are not spending. */
export const isSpending = (entry: Entry) =>
  (entry.kind === 'charge' || entry.kind === 'reversal') && entry.item !== 'top-up' && entry.item !== 'adjustment';
/** An item not known here belongs to neither, and shows under all spending. */
const groupOf = (entry: Entry) => (entry.item === 'ai-membership' ? 'ai' : entry.item === 'proxy-subscription' ? 'proxy-pay' : entry.item.startsWith('cloud-mac-') ? 'mac' : entry.item.endsWith('-vpn') ? 'vpn' : null);
export function spending(entries: Entry[], group: Group, month?: string) {
  return entries.filter(entry =>
    isSpending(entry) && (group === 'all' || groupOf(entry) === group) && (!month || monthOf(entry.at) === month));
}
export const spentCents = (entries: Entry[]) => 0 - entries.reduce((sum, entry) => sum + entry.amountCents, 0);

/** Loads the append-only history page by page, newest first, and keeps it complete from the top. */
export class Ledger {
  entries: Entry[] = [];
  more = true;
  balanceCents = 0;
  heldCents = 0;
  topUp: BalancePage['topUp'] = null;
  private queue: Promise<unknown> = Promise.resolve();
  private fetchPage: (before?: string) => Promise<BalancePage>;
  private changed: () => void;

  constructor(fetchPage: (before?: string) => Promise<BalancePage>, changed: () => void = () => {}) {
    this.fetchPage = fetchPage;
    this.changed = changed;
  }

  // One step at a time, so a refresh and an older page cannot overwrite each other.
  private step<T>(task: () => Promise<T>) {
    const result = this.queue.then(task);
    this.queue = result.catch(() => {});
    return result;
  }

  refresh() {
    return this.step(async () => {
      const first = await this.fetchPage();
      const known = new Set(this.entries.map(entry => entry.id));
      const fresh: Entry[] = [];
      let page = first;
      for (;;) {
        fresh.push(...page.entries.filter(entry => !known.has(entry.id)));
        if (!known.size || !page.more || page.entries.some(entry => known.has(entry.id))) break;
        page = await this.fetchPage(page.entries.at(-1)!.id);
      }
      if (!known.size) this.more = page.more;
      this.entries = [...fresh, ...this.entries];
      this.balanceCents = first.balanceCents;
      this.heldCents = first.heldCents ?? 0;
      this.topUp = first.topUp;
      this.changed();
    });
  }

  /** True once every entry of the month, or of all time without one, is here. */
  covers(month?: string) {
    const oldest = this.entries.at(-1);
    return !this.more || Boolean(month && oldest && monthOf(oldest.at) < month);
  }

  async loadUntil(done: () => boolean) {
    while (this.more && !done()) {
      await this.step(async () => {
        if (!this.more || done()) return;
        const page = await this.fetchPage(this.entries.at(-1)?.id);
        this.entries = [...this.entries, ...page.entries];
        this.more = page.more;
        this.changed();
      });
    }
  }
}

/** UTF-8 with a byte order mark, so Excel reads Chinese correctly. */
export function toCsv(rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    // Text that a spreadsheet would run as a formula is kept as text.
    const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
