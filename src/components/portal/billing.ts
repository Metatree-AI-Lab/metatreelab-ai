import type { Locale } from '../../config/site';
import type { BillingDocument, PaymentRequest } from './api';
import { nameOf, translate } from './text.ts';

export const isOpen = (request: PaymentRequest) => request.status === 'open' || request.status === 'part-paid';

export function documentName({ kind, gstCents }: Pick<BillingDocument, 'kind' | 'gstCents'>, lang: Locale) {
  const t = translate(lang);
  return nameOf({
    receipt: t('收据', 'Receipt'),
    'tax-invoice': t('税务发票', 'Tax invoice'),
    'credit-note': t('贷记单', 'Credit note'),
    // Where GST counts at the time of use, the statement is the tax invoice of the month.
    statement: gstCents === null ? t('月结单', 'Monthly statement') : t('税务发票及月结单', 'Tax invoice and monthly statement'),
  }, kind, t('其他文件', 'Other document'));
}
export const fileName = (document: BillingDocument, extension: string, lang: Locale) =>
  [documentName(document, lang), document.number, document.month].filter(Boolean).join(' ') + '.' + extension;

const symbols: Record<string, string> = { AUD: 'A$', USD: 'US$', CNY: 'CN¥', SGD: 'S$', HKD: 'HK$', NZD: 'NZ$' };
export const amountIn = (cents: number, currency: string) =>
  nameOf(symbols, currency, currency + ' ') + (cents / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const codes = 'AU NZ SG HK CN TW MO MY ID TH VN PH JP KR IN US CA GB IE DE FR NL BE LU CH AT IT ES PT SE NO DK FI IS PL CZ SK HU RO BG GR HR SI EE LV LT MT CY AE SA QA KW BH OM IL TR EG ZA NG KE GH MA MX BR AR CL CO PE UY CR PA PK BD LK NP MM KH LA BN MN KZ UZ FJ PG NC PF WS TO VU SB GU MU MV GE AM AZ UA RS BA ME MK AL MD LI MC AD SM KY VG BM BS BB JM TT DO GT HN SV NI EC BO PY'.split(' ');
export function countries(lang: Locale) {
  const names = new Intl.DisplayNames([lang === 'zh' ? 'zh-CN' : 'en-AU'], { type: 'region' });
  return codes.map(code => ({ code, name: names.of(code) ?? code }));
}

export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
