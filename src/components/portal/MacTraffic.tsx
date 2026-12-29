import type { MacTraffic as Traffic } from './api';
import { dateTime, money } from './text';
import { Card, Facts, useLang } from './ui';

const gb = (bytes: number) => (bytes / 1e9).toLocaleString('en-AU', { maximumFractionDigits: 1 }) + ' GB';

/** Traffic used and left, for all Macs of the company together. */
export default function MacTraffic({ traffic: { includedBytes: included, usedBytes: used, remainingBytes: left, paidLeftBytes, measuredAt, centsPerGb } }: { traffic: Traffic }) {
  const { lang, t } = useLang();
  const over = Math.max(0, used - included);
  const price = centsPerGb ? t(`，每 GB ${money(centsPerGb.AUD)}`, ` at ${money(centsPerGb.AUD)} per GB`) : '';
  return (
    <Card wide title={t('网络流量', 'Network traffic')}>
      <Facts rows={[
        [t('已用', 'Used'), gb(used)],
        [t('剩余', 'Left'), `${gb(left)} / ${gb(included)}`],
        ...(over ? [[t('超出', 'Beyond the included traffic'), gb(over)] as [string, string]] : []),
        ...(paidLeftBytes ? [[t('已购流量剩余', 'Left of the traffic bought'), gb(paidLeftBytes)] as [string, string]] : []),
      ]} />
      <progress max={included || 1} value={included - left} aria-label={t('已用流量', 'Traffic used')} />
      {!included ? null : left <= 0 ? <p className="mp-warn">{t(`送的流量用完了，之后从余额扣${price}。余额不够时 Mac 会暂停，不会欠费。`, `The included traffic is used up. More is taken from the balance${price}. If the balance is too low, the Mac pauses, so nothing is owed.`)}</p>
        : left <= included * 0.2 && <p className="mp-warn">{t(`送的流量已经用了 80% 以上。用完后从余额扣${price}。`, `More than 80% of the included traffic is used. After that, it is taken from the balance${price}.`)}</p>}
      <p className="mp-small">{t('只算从 Mac 传出去的数据，包括桌面画面。买小时数会按比例加流量。', 'Only data sent out of the Mac counts, including the desktop picture. Buying hours adds traffic in proportion.')}{measuredAt && t(` 读数时间 ${dateTime(measuredAt, lang)}`, ` Measured ${dateTime(measuredAt, lang)}`)}</p>
    </Card>
  );
}
