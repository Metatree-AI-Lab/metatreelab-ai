/** Prices are written as "A$19 / US$12.39 / ¥82.77". The page shows one of the three. */
export const currencies = [
  { id: 'AUD', symbol: 'A$', zh: '澳元', en: 'Australian dollars' },
  { id: 'USD', symbol: 'US$', zh: '美元', en: 'US dollars' },
  { id: 'CNY', symbol: '¥', zh: '人民币', en: 'Chinese yuan' },
] as const;
export type Currency = (typeof currencies)[number]['id'];
export const CURRENCY_KEY = 'currency';

const amount = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const triple = new RegExp(String.raw`(A\$${amount}) \/ (US\$${amount}) \/ (¥${amount})`, 'g');

/** The text around the prices, and each price in the three currencies. */
export function splitPrices(text: string): (string | Record<Currency, string>)[] {
  const parts: (string | Record<Currency, string>)[] = [];
  let end = 0;
  for (const match of text.matchAll(triple)) {
    if (match.index > end) parts.push(text.slice(end, match.index));
    parts.push({ AUD: match[1], USD: match[2], CNY: match[3] });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

/** Plain text with one currency only. */
export const inCurrency = (text: string, currency: Currency) =>
  splitPrices(text).map(part => (typeof part === 'string' ? part : part[currency])).join('');

/** For scripts that change a price on the page. */
export function showPrices(target: HTMLElement, text: string) {
  target.replaceChildren(...splitPrices(text).map(part => {
    if (typeof part === 'string') return part;
    const group = document.createElement('span');
    group.className = 'cur';
    group.append(...currencies.map(({ id }) => {
      const value = document.createElement('span');
      value.dataset.cur = id;
      value.textContent = part[id];
      return value;
    }));
    return group;
  }));
}
