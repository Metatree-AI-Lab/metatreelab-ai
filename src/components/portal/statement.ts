import type { Locale } from '../../config/site';
import type { Entry, PlanId } from './api';
import { toCsv } from './ledger.ts';
import { allPlans, nameOf, planName, regionName, translate } from './text.ts';

/** Kinds and items the server may add later get a general name. */
export function describe(entry: Entry, lang: Locale) {
  const t = translate(lang);
  const mac = entry.item === 'cloud-mac-hours';
  const traffic = entry.item === 'cloud-mac-traffic';
  const vpn = allPlans.includes(entry.item as PlanId);
  const adjusted = t('余额调整', 'Balance adjustment');
  const kinds: Record<string, string> = {
    topup: t('充值', 'Top-up'), charge: t('扣费', 'Charge'), adjustment: adjusted,
    reversal: entry.item === 'top-up' ? entry.amountCents > 0 ? t('撤回的充值已恢复', 'Top-up restored') : t('充值撤回', 'Top-up reversed') : t('退回余额', 'Returned to balance'),
  };
  const items: Record<string, string> = {
    'top-up': t('余额', 'Balance'), adjustment: adjusted,
    'cloud-mac-hours': t('云端 Mac 小时数', 'Cloud Mac hours'), 'cloud-mac-traffic': t('云端 Mac 流量', 'Cloud Mac traffic'), 'ai-membership': t('AI 会员', 'AI membership'), 'proxy-subscription': t('代付订阅', 'Subscription payment'),
    ...Object.fromEntries(allPlans.map(id => [id, planName(id, lang)])),
  };
  return {
    type: nameOf(kinds, entry.kind, t('其他变动', 'Other change')),
    product: nameOf(items, entry.item, t('其他项目', 'Other item')),
    region: mac || traffic ? regionName(entry.region, lang) : '',
    model: entry.mac ?? '',
    unit: entry.quantity === undefined ? '' : traffic ? 'GB' : mac ? t('小时', entry.quantity === 1 ? 'hour' : 'hours')
      : vpn || entry.item === 'ai-membership' ? t('席', entry.quantity === 1 ? 'seat' : 'seats') : '',
  };
}

const stamp = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 19).replace('T', ' ');
};
export function spendingCsv(entries: Entry[], lang: Locale) {
  const t = translate(lang);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return toCsv([
    [
      t(`时间（${zone}）`, `Time (${zone})`), t('类型', 'Type'), t('项目', 'Item'), t('机房', 'Region'), t('机型', 'Model'),
      t('数量', 'Quantity'), t('单位', 'Unit'), t('账期开始', 'Period start'), t('账期结束', 'Period end'),
      t('金额（澳元，扣费为负）', 'Amount (AUD, charges are negative)'), t('变动后余额（澳元）', 'Balance after (AUD)'), t('流水号', 'Entry ID'),
    ],
    ...entries.map(entry => {
      const about = describe(entry, lang);
      return [
        stamp(entry.at), about.type, about.product, about.region, about.model, entry.quantity ?? '', about.unit,
        stamp(entry.periodStart), stamp(entry.periodEnd),
        Number((entry.amountCents / 100).toFixed(2)), Number((entry.balanceAfterCents / 100).toFixed(2)), entry.id,
      ];
    }),
  ]);
}
