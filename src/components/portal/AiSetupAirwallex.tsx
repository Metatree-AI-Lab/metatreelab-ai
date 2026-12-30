import { useEffect, useRef, useState } from 'react';
import { useLang } from './ui';

export type AirwallexCheckout = { channel: 'airwallex'; id: string; secret: string; env: 'demo' | 'prod'; methods: string[] };
export type SetupCheckout = AirwallexCheckout | { channel: 'stripe'; url: string };
type DropIn = { mount: (element: HTMLElement) => void; destroy: () => void; on: (event: 'ready' | 'error' | 'success', handler: () => void) => void };
type SDK = { init: (options: { env: string; enabledElements: ['payments']; locale: 'zh' | 'en' }) => Promise<{ payments: { createElement: (name: 'dropIn', options: object) => Promise<DropIn | null> } }> };
const sdk = () => (window as Window & { AirwallexComponentsSDK?: SDK }).AirwallexComponentsSDK;
let loading: Promise<SDK> | undefined;

function loadSdk() {
  loading ??= new Promise<SDK>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://static.airwallex.com/components/sdk/v1/index.js';
    script.onload = () => { const loaded = sdk(); if (loaded) resolve(loaded); else reject(new Error('Airwallex SDK unavailable')); };
    script.onerror = () => { script.remove(); reject(new Error('Airwallex SDK unavailable')); };
    document.head.append(script);
  }).catch(error => { loading = undefined; throw error; });
  return loading;
}

export default function AiSetupAirwallex({ payment, complete, close }: { payment: AirwallexCheckout; complete: () => void; close: () => void }) {
  const { lang, t } = useLang();
  const target = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ complete });
  callbacks.current.complete = complete;
  const [state, setState] = useState<'loading' | 'ready' | 'retry'>('loading');
  useEffect(() => {
    let current = true;
    let element: DropIn | null;
    const begin = async () => {
      const library = await loadSdk();
      if (!current) return;
      const { payments } = await library.init({ env: payment.env, enabledElements: ['payments'], locale: lang });
      if (!current) return;
      element = await payments.createElement('dropIn', {
        intent_id: payment.id, client_secret: payment.secret, currency: 'CNY',
        methods: payment.methods, mode: 'payment', disableAutoCurrencyConversion: true,
      });
      if (!current) { element?.destroy(); return; }
      if (!element || !target.current) throw new Error('Airwallex checkout unavailable');
      element.on('ready', () => setState('ready'));
      element.on('error', () => setState('retry'));
      element.on('success', () => callbacks.current.complete());
      element.mount(target.current);
    };
    void begin().catch(() => { if (current) setState('retry'); });
    return () => { current = false; element?.destroy(); };
  }, [payment, lang]);
  return <div className="mp-form">
    {state === 'loading' && <p role="status">{t('正在打开 Airwallex 收银台…', 'Opening Airwallex checkout…')}</p>}
    {state === 'retry' && <p role="alert">{t('付款没有确认。如已扣款，请先核对订单进度。', 'Payment is unconfirmed. If you were charged, check the order status first.')}</p>}
    <div ref={target} style={{ width: '100%' }} />
    <button type="button" className="mp-button" onClick={close}>{t('返回订单', 'Back to order')}</button>
  </div>;
}
