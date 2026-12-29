import { useEffect, useState } from 'react';
import { ApiError, type Provider } from './api';
import { nextCheck, paymentText, type PaymentCheck } from './payment';
import { money } from './text';
import type { Tools } from './types';
import { Card, useLang } from './ui';

/** Follows one payment after the customer comes back from the payment page. */
export default function PaymentStatus({ id, provider, tools: { request, refresh, go } }: { id: string; provider: Provider; tools: Pick<Tools, 'request' | 'refresh' | 'go'> }) {
  const { t } = useLang();
  const [check, setCheck] = useState<PaymentCheck>({ status: 'pending', amountCents: 0 });
  const [unknown, setUnknown] = useState(false);
  useEffect(() => {
    const started = Date.now();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    // Out of the address, so a reload does not tell the same news again.
    const settled = () => go({ view: 'topups' }, true);
    async function ask() {
      let next: PaymentCheck | undefined;
      try {
        next = await request<PaymentCheck>(`/business/balance/top-ups/${encodeURIComponent(id)}/check`, 'POST');
      } catch (error) {
        if (stopped) return;
        if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
          setUnknown(true);
          return settled();
        }
        // Anything else says nothing about the payment, so the next round asks again.
      }
      if (stopped) return;
      if (next && next.status !== 'pending') {
        setCheck(next);
        settled();
        if (next.status === 'paid') void refresh().catch(() => {});
        return;
      }
      const wait = nextCheck(Date.now() - started);
      if (wait !== null) timer = setTimeout(ask, wait);
    }
    void ask();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id, request, refresh, go]);
  if (unknown) return null;
  return (
    <Card wide title={t('这次付款', 'Your payment')}>
      <p role="status" className={check.status === 'failed' || check.status === 'review' ? 'mp-warn' : undefined}>{paymentText(check, t, money, provider)}</p>
    </Card>
  );
}
