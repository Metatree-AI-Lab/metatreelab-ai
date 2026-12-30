import { useEffect, useState } from 'react';
import { ApiError, type PlanId, type Provider } from './api';
import { clearOrder, nextCheck, paymentText, readOrder, type PaymentCheck } from './payment';
import { keepPurchase, keptPurchase, placeOf, purchaseForTopUp } from './purchase';
import { amountIn } from './billing';
import { money } from './text';
import type { Tools } from './types';
import { Card, useLang } from './ui';

type Props = {
  id: string;
  provider: Provider;
  balanceCents: number;
  plan?: PlanId;
  tools: Pick<Tools, 'request' | 'refresh' | 'go'>;
  /** Not paid after all, so the form is needed again. */
  failed: () => void;
  /** Leaves this payment and goes back to the form. */
  leave: () => void;
};

/** Follows one payment, from when its page was opened until the outcome is known. */
export default function PaymentStatus({ id, provider, balanceCents, plan, tools: { request, refresh, go }, failed, leave }: Props) {
  const { t } = useLang();
  const [check, setCheck] = useState<PaymentCheck>({ status: 'pending', amountCents: 0 });
  const [current, setCurrent] = useState(false);
  const order = readOrder();
  const back = () => {
    const selected = purchaseForTopUp(id)?.plan ?? plan ?? keptPurchase()?.plan;
    go({ view: 'vpn', ...(selected ? { plan: selected } : {}) });
  };
  const price = order && amountIn(order.payCents ?? order.cents, order.currency ?? 'AUD');
  useEffect(() => {
    const started = Date.now();
    let stopped = false;
    let mounted = true;
    let asking = false;
    let timer: ReturnType<typeof setTimeout>;
    // Out of the address, so a reload does not tell the same news again.
    const settled = () => { stopped = true; clearOrder(); go({ view: 'topups', ...(plan ? { plan } : {}) }, true); };
    async function ask() {
      if (asking || stopped) return;
      asking = true;
      clearTimeout(timer);
      let next: PaymentCheck | undefined;
      try {
        next = await request<PaymentCheck>(`/business/balance/top-ups/${encodeURIComponent(id)}/check`, 'POST');
      } catch (error) {
        if (stopped) return;
        if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
          settled();
          return leave();
        }
        // Anything else says nothing about the payment, so the next round asks again.
      }
      asking = false;
      if (stopped) return;
      if (next && next.status !== 'pending') {
        setCheck(next);
        settled();
        if (next.status === 'failed') failed();
        if (next.status === 'paid') void refresh().then(() => {
          if (!mounted) return;
          setCurrent(true);
          // Paid in order to open a plan, so that carries on by itself.
          const purchase = purchaseForTopUp(id);
          if (!purchase) return;
          keepPurchase({ ...purchase, paid: next.amountCents >= purchase.missingCents });
          go(placeOf(purchase));
        }, () => {});
        return;
      }
      const wait = nextCheck(Date.now() - started);
      if (wait !== null) timer = setTimeout(ask, wait);
    }
    // Coming back from the tab of the payment page.
    const back = () => { if (!document.hidden) void ask(); };
    document.addEventListener('visibilitychange', back);
    void ask();
    return () => { mounted = false; stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', back); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, request, refresh, go]);
  const { status } = check;
  const title = { pending: t('正在确认付款', 'Confirming your payment'), paid: t('充值成功', 'Top-up complete'), failed: t('没有付款', 'Not paid'), review: t('正在人工核对', 'Being checked by us') }[status];
  return (
    <Card wide title={title}>
      <p role="status" className={status === 'failed' || status === 'review' ? 'mp-warn' : undefined}>{paymentText(check, t, money, provider)}</p>
      {status === 'paid' && <>
        {current && <p>{t('现在余额', 'Balance now')} <strong>{money(balanceCents)}</strong></p>}
        <button type="button" className="mp-button mp-main" onClick={back}>{t('去开通 VPN', 'Set up VPN')}</button>
        <button type="button" className="mp-link" onClick={leave}>{t('再充一笔', 'Top up again')}</button>
      </>}
      {status === 'pending' && <>
        {order?.id === id && provider === 'airwallex' && <p><a className="mp-link" href={order.url} target="_blank" rel="noopener">{t(`还没付？打开付款页 ${price}`, `Not paid yet? Open the payment page for ${price}`)} →</a></p>}
        <button type="button" className="mp-link" onClick={() => { go({ view: 'topups' }, true); leave(); }}>{t('没有付，改金额或付款方式', 'I have not paid. Change the amount or method')}</button>
      </>}
    </Card>
  );
}
