import type { Provider } from './api';
import type { T } from './text';

/** The last payment page that was opened. Kept in this tab, so that going back neither loses the amount nor makes a second order. */
export type OpenOrder = { id: string; url: string; cents: number; provider: Provider; at: number };
const KEY = 'metatree-top-up';
// Stripe closes its page after 24 hours.
const USABLE = 20 * 3_600_000;
export function readOrder(now = Date.now()): OpenOrder | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return typeof saved?.id === 'string' && now - saved.at < USABLE ? saved : null;
  } catch {
    return null;
  }
}
export const saveOrder = (order: OpenOrder) => sessionStorage.setItem(KEY, JSON.stringify(order));
export const clearOrder = () => sessionStorage.removeItem(KEY);

/** pending: the payment provider has not confirmed it. review: it does not match, and we check it by hand. */
export type PaymentCheck = { status: 'pending' | 'paid' | 'failed' | 'review'; amountCents: number };

/** How long to wait before asking again, for a payment first asked about this long ago. Null: stop asking. */
export const nextCheck = (elapsed: number) => (elapsed < 60_000 ? 5_000 : elapsed < 20 * 60_000 ? 20_000 : null);

export const providerName = (provider: Provider, t: T) => provider === 'airwallex'
  ? t('Airwallex，可用的付款方式以付款页显示为准', 'Airwallex, with the payment methods shown on its payment page')
  : t('Stripe，银行卡', 'Stripe, by card');

/** Coming back from the payment page proves nothing, so the text follows the server's status only. */
export function paymentText({ status, amountCents }: PaymentCheck, t: T, money: (cents: number) => string, provider: Provider = 'stripe') {
  switch (status) {
    // Its payment page stays open in another tab, so the customer may not have paid yet.
    case 'pending': return provider === 'airwallex' ? t('付完后这里会自动更新，通常几分钟内到账。已经付过就不用再付一次。', 'This updates by itself after you pay, usually within a few minutes. If you have already paid, do not pay again.')
      : t('付款正在确认，通常 3 到 15 分钟到账。这个页面会自动更新，不用再付一次。', 'We are confirming your payment. It usually arrives within 3 to 15 minutes. This page updates by itself, so there is no need to pay again.');
    case 'paid': return t(`${money(amountCents)} 已到账。`, `${money(amountCents)} has been added to your balance.`);
    case 'failed': return t('这次没有付款成功，也没有扣款，可以重新充值。', 'This payment was not completed and you were not charged. You can top up again.');
    case 'review': return t('付款信息需要人工核对，暂时没有加进余额。我们已经收到提醒，请不要重复付款。', 'We need to check this payment by hand, so it is not in your balance yet. We have been alerted. Please do not pay again.');
  }
}
