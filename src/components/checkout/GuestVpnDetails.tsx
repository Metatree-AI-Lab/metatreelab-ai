import { useState } from 'react';
import { LIGHT_VPN_TRAFFIC_GB } from '../../data/enterprise';
import { day, vpnRegion } from '../portal/text';
import { Copy, useLang } from '../portal/ui';
import { named } from '../portal/vless';
import VpnConfigCode from '../portal/VpnConfigCode';
import type { VpnDelivery, VpnNode } from './checkout';

export default function GuestVpnDetails({ delivery, light }: { delivery: VpnDelivery; light: boolean }) {
  const { lang, t } = useLang();
  return <>
    <h2>{t('VPN 配置已就绪', 'Your VPN configurations are ready')}</h2>
    <p>{t('扫码导入，或复制对应地区的链接，在 VPN 应用中从剪贴板添加。请妥善保管这些配置。', 'Scan a QR code to import it, or copy a region’s link and add it from your clipboard in your VPN app. Keep these configurations private.')}</p>
    <dl className="checkout__details">
      <div><dt>{t('有效期至', 'Valid until')}</dt><dd>{day(delivery.validUntil, lang)}</dd></div>
      {light && <div><dt>{t('每月流量', 'Monthly data')}</dt><dd>{LIGHT_VPN_TRAFFIC_GB} GB</dd></div>}
    </dl>
    {delivery.seats ? delivery.seats.map(({ seat, nodes }, index) =>
      <VpnSeat key={seat} seat={seat} nodes={nodes} initiallyOpen={index === 0} />,
    ) : <VpnNodes nodes={delivery.nodes} />}
  </>;
}

function VpnSeat({ seat, nodes, initiallyOpen }: { seat: number; nodes: VpnNode[]; initiallyOpen: boolean }) {
  const { t } = useLang();
  const [open, setOpen] = useState(initiallyOpen);
  return <details className="checkout__vpn-seat" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{t(`席位 ${seat}`, `Seat ${seat}`)}</summary>
    {open && <VpnNodes nodes={nodes} />}
  </details>;
}

function VpnNodes({ nodes }: { nodes: VpnNode[] }) {
  const { lang, t } = useLang();
  return <ul className="checkout__vpn-nodes" aria-label={t('各地区 VPN 配置', 'VPN configurations by region')}>
    {nodes.map(({ region, vlessUrl }) => {
      const name = vpnRegion(region, lang);
      const link = named(vlessUrl, region, lang);
      return <li key={region}>
        <VpnConfigCode country={region} name={name} link={link} />
        <label>
          <span>{t(`${name}配置链接`, `${name} configuration link`)}</span>
          <input type="text" readOnly dir="ltr" autoComplete="off" spellCheck={false} value={link} onFocus={event => event.currentTarget.select()} />
        </label>
        <Copy className="btn-ghost" text={link} label={t('复制链接', 'Copy link')} />
      </li>;
    })}
  </ul>;
}
