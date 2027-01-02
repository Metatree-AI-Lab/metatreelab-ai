import { useLayoutEffect, useRef, useState, type Ref } from 'react';
import { Flag } from './Countries';
import { useLang } from './ui';

export const VPN_PROTOCOL = 'VLESS + Reality';

/** Show the direct VPN configuration. The canvas is drawn locally and never sent to a QR service. */
export default function VpnConfigCode({ link, country, name, ref }: {
  link: string;
  country?: string;
  name: string;
  ref?: Ref<HTMLElement>;
}) {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useLayoutEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const clear = () => target.getContext('2d')?.clearRect(0, 0, target.width, target.height);
    let active = true;
    setStatus('loading');
    clear();

    import('qrcode').then(async ({ default: qr }) => {
      if (!active) return;
      await qr.toCanvas(target, link, { width: 600, margin: 4 });
      if (active) {
        target.removeAttribute('style');
        setStatus('ready');
      }
    }).catch(() => { if (active) setStatus('failed'); });

    return () => { active = false; clear(); };
  }, [link]);

  return <figure ref={ref}>
    <canvas ref={canvas} role="img" aria-label={t(`${name}的二维码`, `QR code for ${name}`)} hidden={status !== 'ready'} />
    {status === 'failed' && <p role="status">{t('二维码没有生成，请用“复制链接”。', 'The QR code could not be made. Use “Copy link” instead.')}</p>}
    <figcaption>{country && <Flag country={country} />}<span>{name} · {VPN_PROTOCOL}</span></figcaption>
  </figure>;
}
