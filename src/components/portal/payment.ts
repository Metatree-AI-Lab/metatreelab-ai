import type { T } from './text';

/** pending: the payment provider has not confirmed it. review: it does not match, and we check it by hand. */
export type PaymentCheck = { status: 'pending' | 'paid' | 'failed' | 'review'; amountCents: number };

/** How long to wait before asking again, for a payment first asked about this long ago. Null: stop asking. */
export const nextCheck = (elapsed: number) => (elapsed < 60_000 ? 5_000 : elapsed < 20 * 60_000 ? 20_000 : null);

/** Coming back from the payment page proves nothing, so the text follows the server's status only. */
export function paymentText({ status, amountCents }: PaymentCheck, t: T, money: (cents: number) => string) {
  switch (status) {
    case 'pending': return t('付款正在确认，通常 3 到 15 分钟到账。这个页面会自动更新，不用再付一次。', 'We are confirming your payment. It usually arrives within 3 to 15 minutes. This page updates by itself, so there is no need to pay again.');
    case 'paid': return t(`${money(amountCents)} 已到账。`, `${money(amountCents)} has been added to your balance.`);
    case 'failed': return t('这次没有付款成功，也没有扣款，可以重新充值。', 'This payment was not completed and you were not charged. You can top up again.');
    case 'review': return t('付款信息需要人工核对，暂时没有加进余额。我们已经收到提醒，请不要重复付款。', 'We need to check this payment by hand, so it is not in your balance yet. We have been alerted. Please do not pay again.');
  }
}
