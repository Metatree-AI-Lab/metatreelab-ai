import { useState } from 'react';
import { siteConfig } from '../../config/site';
import { auTerm, australianMac, australianMonths, byDay, macAmount, macHours, macHoursQuote } from '../../data/enterprise';
import { dedicatedMacs } from '../../data/dedicated-macs';
import { macModels } from '../../data/mac-models';
import MacShop, { fitChoice, macTitle, wholeHours, type Choice } from '../mac/MacShop';
import { client, type Macs, type Me } from './api';
import { hoursCents } from './hours';
import { listPrice, money } from './text';
import type { MacActions, Tools } from './types';
import { Card, useLang } from './ui';

type Kind = 'hourly' | 'dedicated';
type Asked = { what: string; email: string };

/** Three currencies: the first one large, the others small. */
function Amount({ text, unit }: { text: string; unit?: string }) {
  const [first, ...rest] = text.split(' / ');
  return <>{first}{unit && <small>{unit}</small>}<small className="mp-also">{rest.join(' / ')}</small></>;
}

const leastHours = (macs: Macs) => macs.available ? macs.rules.minHours : macHours.min;
/** What the address asks for, so a link or a way back from paying keeps the choice. */
export function firstChoice(query: URLSearchParams, macs: Macs): Choice {
  const models = macs.available ? macs.models : macModels;
  const [model, hours] = [query.get('model'), query.get('hours') ?? ''];
  return fitChoice({ model: models.some(item => item.id === model) ? model! : 'sg-m1', hours: wholeHours(hours, leastHours(macs)) ? hours : String(leastHours(macs)) });
}

type Props = { macs: Macs; balance: number; company: string; query: URLSearchParams; choice: Choice; choose: (choice: Choice) => void; actions: MacActions; tools: Tools };
/**
 * Hourly Macs and the monthly one in Australia. While we set Macs up ourselves, the button sends a
 * request with everything chosen here. Once the server sells hours, they are bought from the balance.
 */
export default function MacApply({ macs, balance, company, query, choice, choose, actions, tools }: Props) {
  const { lang, t } = useLang();
  const kind: Kind = query.get('mac') === 'dedicated' ? 'dedicated' : 'hourly';
  const [machine, setMachine] = useState(dedicatedMacs[0].id);
  const [asked, setAsked] = useState<Asked>();
  const minHours = leastHours(macs);
  const hours = wholeHours(choice.hours, minHours);
  const forSale = macs.available ? macs.models.find(item => item.id === choice.model) ?? macs.models[0] : undefined;
  const cost = forSale ? hoursCents(forSale, hours) : 0;
  const quote = (id: string, count: number) => macHoursQuote(lang, id, String(count))!;
  const cheapest = (forSale ? macs.models : macModels).reduce((low, model) => (model.dayCents < low.dayCents ? model : low));

  async function send(what: string, lines: string[]) {
    let email = '';
    const sent = await tools.act(async () => {
      const me = await tools.request<Me>('/business/auth/me');
      email = me.email ?? '';
      const name = me.name || company || email;
      await client(new URL(siteConfig.contact.apiUrl).origin)('/business-inquiry', 'POST', {
        source: 'metatree', locale: lang, companyName: me.business?.name || company || name, contactName: name, email,
        services: ['enterprise-services'], description: lines.join('\n'),
      });
    }, undefined, error => error.status === 429 ? t('提交太频繁了，请过几分钟再试。', 'Too many attempts. Please wait a few minutes.')
      : t('申请没有发出去，请再试一次。', 'Your request was not sent. Please try again.'));
    if (sent) setAsked({ what, email });
  }
  function applyHourly() {
    const model = macModels.find(item => item.id === choice.model)!;
    const what = `${macTitle(model, lang)} · ${macAmount(lang, model.id, hours)}`;
    void send(what, [t('从企业门户申请云端 Mac。', 'Cloud Mac request from the business portal.'), what, model.name, t('总价：', 'Total: ') + quote(model.id, hours).total]);
  }
  async function buy() {
    if (!forSale) return;
    if (balance < cost) {
      // Coming back from paying finds the same choice.
      tools.go({ view: 'macs', model: forSale.id, hours: String(hours) }, true);
      tools.go({ view: 'topups' });
      return;
    }
    const name = macTitle(forSale, lang);
    const amount = macAmount(lang, forSale.id, hours);
    if (await tools.ask({
      title: t(`买 ${amount} ${name}？`, `Buy ${amount} of ${name}?`),
      body: t(`现在从余额扣 ${money(cost)}。只能用在这个机房的这款机型，没用完留着下次用，不退款。`, `${money(cost)} is taken from your balance now. It is for this model in this region. What you do not use stays for next time and is not refunded.`),
      action: t('确认购买', 'Buy'),
    })) await tools.act(() => actions.buy(forSale.id, hours), t(`已买 ${amount}，现在就能用。`, `${amount} added and ready to use.`));
  }
  function applyDedicated() {
    const { name } = dedicatedMacs.find(item => item.id === machine)!;
    const what = `${australianMac[lang]} · ${name}`;
    void send(what, [t('从企业门户申请澳洲独立 Mac。', 'Request for a dedicated Mac in Australia from the business portal.'), what, `${australianMac.monthly}${t(' / 月', ' per month')}`, auTerm[lang]]);
  }

  if (asked) return (
    <Card wide title={t('申请已提交', 'Request sent')}>
      <p className="mp-strong">{asked.what}</p>
      <p>{t(`确认有机器后，我们发邮件到 ${asked.email}，你付款后开通。`, `Once we confirm a machine is free, we email ${asked.email}. It is set up after you pay.`)}</p>
      <button type="button" className="mp-button" onClick={() => setAsked(undefined)}>{t('再申请一台', 'Request another Mac')}</button>
    </Card>
  );
  const note = t('现在不扣钱。确认有机器后联系你付款开通。', 'Nothing is charged now. We contact you to pay once a machine is confirmed.');
  const kinds = [
    { id: 'hourly', photo: '/enterprise/mac-studio.webp', name: t('云端 Mac', 'Cloud Mac'), line: t(`24 小时 A$${cheapest.dayCents / 100} 起`, `24 hours from A$${cheapest.dayCents / 100}`) },
    { id: 'dedicated', photo: '/enterprise/imac.webp', name: australianMac[lang], line: t(`每月 ${australianMac.monthly.split(' / ')[0]}，${australianMonths} 个月起订`, `${australianMac.monthly.split(' / ')[0]} a month, ${australianMonths}-month minimum`) },
  ] as const;
  return (
    <div className="mp-wide mp-macs" id="buy-hours">
      <div className="mp-kinds" role="group" aria-label={t('怎么租', 'How to rent')}>
        {kinds.map(item => (
          <button key={item.id} type="button" aria-pressed={item.id === kind} onClick={() => tools.go({ view: 'macs', mac: item.id }, true)}>
            <img src={item.photo} alt="" width="960" height="720" />
            <span><b>{item.name}</b><small>{item.line}</small></span>
          </button>
        ))}
      </div>
      {kind === 'hourly' && forSale ? (
        <MacShop lang={lang} models={macs.models} choice={choice} choose={choose} minHours={minHours} price={(model, count, unit) => <>{listPrice(hoursCents(model, count))}{unit && <small>{unit}</small>}</>} hourly={(model, count) => money(hoursCents(model, count) / count)}>
          <button type="button" className="mp-button mp-main ms-go" disabled={tools.busy || !hours} onClick={buy}>{hours && balance < cost ? t(`还差 ${money(cost - balance)}，去付款`, `Pay the missing ${money(cost - balance)}`) : byDay(choice.model) ? t('买天数', 'Buy days') : t('买小时数', 'Buy hours')}</button>
        </MacShop>
      ) : kind === 'hourly' ? (
        <MacShop lang={lang} models={macModels} choice={choice} choose={choose} minHours={minHours} price={(model, count, unit) => <Amount text={quote(model.id, count).total} unit={unit} />} hourly={(model, count) => quote(model.id, count).hourly.split(' / ')[0]}>
          <button type="button" className="mp-button mp-main ms-go" disabled={tools.busy || !hours} onClick={applyHourly}>{t('提交申请', 'Send request')}</button>
          <p>{note}</p>
        </MacShop>
      ) : (
        <div className="ms">
          <fieldset>
            <legend>{t('选一台 Mac', 'Choose a Mac')}</legend>
            <div className="ms-cards">
              {dedicatedMacs.map(item => (
                <label key={item.id} className="ms-card">
                  <input type="radio" name="dedicated" checked={item.id === machine} onChange={() => setMachine(item.id)} />
                  <img src={item.photo} alt={item.alt[lang]} width="960" height="720" />
                  <span className="ms-about"><b>{item.name}</b><span>{item.use[lang]}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <aside className="ms-total">
            <div>
              <p>{australianMac[lang]} · {dedicatedMacs.find(item => item.id === machine)!.name}</p>
              <p>{t('放在澳洲，只给你一位客户用', 'In Australia, for you alone')}</p>
              <strong><Amount text={australianMac.monthly} /></strong>
              <p>{t(`每月，${australianMonths} 个月起订`, `per month, ${australianMonths}-month minimum`)}</p>
            </div>
            <button type="button" className="mp-button mp-main ms-go" disabled={tools.busy} onClick={applyDedicated}>{t('申请独立 Mac', 'Request this Mac')}</button>
            <p>{note}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
