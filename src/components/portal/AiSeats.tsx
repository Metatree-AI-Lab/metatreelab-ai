import { useState, type SubmitEvent } from 'react';
import { count, perTerm, priceOf, termName, type AiModel, type AiOverview, type AiPlan, type AiPlanId, type AiSeatActions, type AiSeatRow, type AiTerm } from './ai';
import type { Person } from './api';
import { day, money } from './text';
import type { Page } from './types';
import { Badge, Card, Shortage, Table, useLang } from './ui';

/** Seats of the company: buying, handing out, limits and renewal. No requests in here. */
export default function AiSeats({ ai, people, tools, actions }: { ai: AiOverview; people: Person[] | null; tools: Page; actions: AiSeatActions }) {
  const { lang, t } = useLang();
  const plans = ai.plans ?? [];
  const seats = ai.seats ?? [];
  const active = (people ?? []).filter(person => person.status === 'active');
  const label = (id: string | null) => {
    const person = people?.find(item => item.id === id);
    return person ? person.name || person.email : t('空席位', 'Free seat');
  };
  const without = active.filter(person => !seats.some(seat => seat.userId === person.id));

  async function assign(seat: AiSeatRow, userId: string | null) {
    if (userId === seat.userId) return;
    if (seat.userId && !await tools.ask({
      title: userId ? t(`把席位换给 ${label(userId)}？`, `Give this seat to ${label(userId)}?`) : t(`收回 ${label(seat.userId)} 的席位？`, `Take back the seat of ${label(seat.userId)}?`),
      body: t(`${label(seat.userId)} 马上不能再用，密钥也会失效。这个月已经用掉的 ${count(seat.used)} 积分跟着席位走，换人不会重新算。`, `${label(seat.userId)} can no longer use AI and their keys stop at once. The ${count(seat.used)} credits used this month stay with the seat and do not start again.`),
      action: userId ? t('换人', 'Change') : t('收回席位', 'Take back'),
    })) return;
    await tools.act(() => actions.assign(seat.id, userId), userId ? t(`席位已经给 ${label(userId)}，对方登录门户就能用。`, `The seat now belongs to ${label(userId)}. They can use it from this portal.`) : t('席位已收回。', 'The seat is free again.'));
  }
  async function upgrade(seat: AiSeatRow, to: AiPlanId, cents: number) {
    const plan = plans.find(item => item.id === to)!;
    if (await tools.ask({
      title: t(`升级到 ${plan.name}？`, `Upgrade to ${plan.name}?`),
      body: t(`现在从余额扣 ${money(cents)}，这个月的积分马上变成 ${count(plan.credits)}，已经用掉的照算。到期日不变，之后按 ${perTerm(priceOf(plan, seat.term), seat.term, t)} 续费。`, `${money(cents)} is taken from your balance now. This month’s credits become ${count(plan.credits)} at once, less what was used. The end date stays the same, and it renews at ${perTerm(priceOf(plan, seat.term), seat.term, t)}.`),
      action: t(`付 ${money(cents)} 升级`, `Pay ${money(cents)}`),
    })) await tools.act(() => actions.upgrade(seat.id, to, cents), t(`已升级到 ${plan.name}。`, `Upgraded to ${plan.name}.`));
  }
  const renewal = (seat: AiSeatRow, on: boolean) => tools.act(() => actions.autoRenew(seat.id, on),
    on ? t('到期会自动续费。', 'It renews automatically.') : t(`不再续费，可以用到 ${day(seat.paidUntil, lang)}。`, `It will not renew and works until ${day(seat.paidUntil, lang)}.`));

  return (
    <div className="mp-grid">
      <Buy plans={plans} balance={ai.balanceCents ?? 0} tools={tools} actions={actions} />
      <Card wide title={t('席位', 'Seats')} action={<span className="mp-small">{t(`共 ${seats.length} 个，${seats.filter(seat => !seat.userId).length} 个没分配`, `${seats.length} in total, ${seats.filter(seat => !seat.userId).length} free`)}</span>}>
        {seats.length ? <Table label={t('席位', 'Seats')} rows={seats} id={seat => seat.id} columns={[
          { name: t('员工', 'Employee'), cell: seat => !people ? label(seat.userId) : (
            <select aria-label={t('选择员工', 'Choose an employee')} value={seat.userId ?? ''} disabled={tools.busy} onChange={event => void assign(seat, event.target.value || null)}>
              <option value="">{t('没有分配', 'Not assigned')}</option>
              {seat.userId && <option value={seat.userId}>{label(seat.userId)}</option>}
              {without.map(person => <option key={person.id} value={person.id}>{person.name || person.email}</option>)}
            </select>
          ) },
          { name: t('档位', 'Plan'), cell: seat => <><b>{seat.name}</b><small>{termName(seat.term, t)}</small></> },
          { name: t('本月积分', 'Credits this month'), number: true, cell: seat => <>{count(seat.used)} / {count(seat.credits)}<small>{t(`${day(seat.monthEnd, lang)} 重新算`, `Start again ${day(seat.monthEnd, lang)}`)}</small></> },
          { name: t('图片', 'Images'), number: true, cell: seat => seat.images ? `${seat.imagesUsed} / ${seat.images}` : '—' },
          { name: t('续费', 'Renewal'), cell: seat => <span className="mp-actions-left">
            <Badge good={seat.autoRenew}>{seat.autoRenew ? t(`${day(seat.paidUntil, lang)} 续 ${money(seat.renewCents)}`, `${money(seat.renewCents)} on ${day(seat.paidUntil, lang)}`) : t(`${day(seat.paidUntil, lang)} 到期`, `Ends ${day(seat.paidUntil, lang)}`)}</Badge>
            <button type="button" className="mp-link" disabled={tools.busy} onClick={() => void renewal(seat, !seat.autoRenew)}>{seat.autoRenew ? t('不再续费', 'Do not renew') : t('恢复续费', 'Renew again')}</button>
          </span> },
          { name: t('升级', 'Upgrade'), cell: seat => seat.upgrades.length ? (
            <select aria-label={t('升级这个席位', 'Upgrade this seat')} value="" disabled={tools.busy} onChange={event => {
              const option = seat.upgrades.find(item => item.plan === event.target.value);
              if (option) void upgrade(seat, option.plan, option.cents);
            }}>
              <option value="">{t('选择档位', 'Choose a plan')}</option>
              {seat.upgrades.map(item => <option key={item.plan} value={item.plan}>{plans.find(plan => plan.id === item.plan)?.name}（{money(item.cents)}）</option>)}
            </select>
          ) : '—' },
        ]} /> : <p className="mp-empty">{t('还没有席位。买了之后在这里分给员工。', 'No seats yet. Buy some, then give them to employees here.')}</p>}
        <ul className="mp-points mp-small">
          <li>{t('席位先从余额扣款再开通，余额不够就不开通，也不会欠费。', 'Seats are paid from your balance before they open. If it does not cover them, nothing opens and nothing is owed.')}</li>
          <li>{t('到期时余额不够，这个席位就停用，员工和密钥马上不能用。', 'If your balance does not cover a renewal, that seat ends and the employee and their keys stop at once.')}</li>
          <li>{t('不再续费的席位用到到期日，不退款。想换低一档，先不续费，到期后再买新的。', 'A seat that is not renewed works until its end date, without a refund. For a smaller plan, let it end and buy a new one.')}</li>
          <li>{t('年付席位每个月发一次积分，用不完不结转。', 'Yearly seats get their credits month by month. Unused credits do not carry over.')}</li>
        </ul>
      </Card>
      <Limits ai={ai} people={active} tools={tools} actions={actions} />
      <Models plans={plans} models={ai.models} />
    </div>
  );
}

function Buy({ plans, balance, tools, actions }: { plans: AiPlan[]; balance: number; tools: Page; actions: AiSeatActions }) {
  const { t } = useLang();
  const [id, setId] = useState<AiPlanId>('plus');
  const [term, setTerm] = useState<AiTerm>('month');
  const [text, setText] = useState('1');
  const plan = plans.find(item => item.id === id) ?? plans[0];
  if (!plan) return null;
  const quantity = /^\d{1,2}$/.test(text) ? Number(text) : 0;
  const valid = quantity >= 1 && quantity <= 50;
  const unit = priceOf(plan, term);
  const total = unit * quantity;
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!valid || !await tools.ask({
      title: t(`买 ${quantity} 个 ${plan.name} 席位？`, `Buy ${quantity} ${plan.name} ${quantity === 1 ? 'seat' : 'seats'}?`),
      body: t(`现在从余额扣 ${money(total)}。到期前余额够就自动续费，随时可以关掉。`, `${money(total)} is taken from your balance now. Seats renew automatically while your balance covers them, and you can turn that off at any time.`),
      action: t(`付 ${money(total)}`, `Pay ${money(total)}`),
    })) return;
    await tools.act(() => actions.buy(plan.id, term, quantity, unit), t(`${quantity} 个席位已开通，在下面分给员工。`, `${quantity} ${quantity === 1 ? 'seat is' : 'seats are'} open. Give them to employees below.`));
  }
  return (
    <Card wide title={t('买席位', 'Buy seats')} action={<span className="mp-small">{t(`余额 ${money(balance)}`, `Balance ${money(balance)}`)}</span>}>
      <form className="mp-form" onSubmit={submit}>
        <fieldset className="mp-choice mp-four"><legend>{t('档位', 'Plan')}</legend>
          <div className="mp-options">{plans.map(item => (
            <label key={item.id} className="mp-option"><input type="radio" name="ai-plan" checked={item.id === plan.id} onChange={() => setId(item.id)} />
              <span><b>{item.name}</b> {perTerm(priceOf(item, term), term, t)}<small>{t(`每月 ${count(item.credits)} 积分`, `${count(item.credits)} credits a month`)}{item.images > 0 && t(`，含 ${item.images} 张图`, `, up to ${item.images} images`)}</small></span>
            </label>
          ))}</div>
        </fieldset>
        <div className="mp-tabs" role="group" aria-label={t('付款周期', 'Billing')}>
          {(['month', 'year'] as const).map(value => <button key={value} type="button" aria-pressed={value === term} onClick={() => setTerm(value)}>{termName(value, t)}</button>)}
        </div>
        <label className="mp-short">{t('席位数（1 到 50）', 'Seats (1 to 50)')}<input inputMode="numeric" value={text} aria-invalid={!valid || undefined} onChange={event => setText(event.target.value)} /></label>
        <p className="mp-strong">{t('合计 ', 'Total ')}<b>{valid ? money(total) : '—'}</b></p>
        {valid && <Shortage need={total} balance={balance} topUp={() => tools.go({ view: 'topups' })} />}
        <button className="mp-button mp-main" disabled={tools.busy || !valid || balance < total}>{t('购买', 'Buy')}</button>
      </form>
    </Card>
  );
}

function Limits({ ai, people, tools, actions }: { ai: AiOverview; people: Person[]; tools: Page; actions: AiSeatActions }) {
  const { t } = useLang();
  const holders = people.filter(person => ai.seats?.some(seat => seat.userId === person.id));
  const [who, setWho] = useState('');
  const chosen = holders.find(person => person.id === who) ?? holders[0];
  const [text, setText] = useState('');
  if (!chosen) return null;
  const limitOf = (id: string) => ai.limits?.find(limit => limit.userId === id)?.credits;
  const seat = ai.seats!.find(item => item.userId === chosen.id)!;
  const value = /^\d{1,12}$/.test(text.replaceAll(',', '')) ? Number(text.replaceAll(',', '')) : null;
  const save = async (credits: number | null) => {
    if (await tools.act(() => actions.limit(chosen.id, credits), credits === null ? t('上限已取消，可以用满席位的积分。', 'The limit is gone. They can use all credits of the seat.') : t(`${chosen.name || chosen.email} 每月最多用 ${count(credits)} 积分。`, `${chosen.name || chosen.email} can use up to ${count(credits)} credits a month.`))) setText('');
  };
  const current = limitOf(chosen.id);
  return (
    <Card wide title={t('每人每月上限', 'Monthly limit per person')}>
      <p>{t('不设上限就能用满席位的积分。用到 80% 和 100% 时，会发邮件给管理员和本人。', 'Without a limit, a person can use all credits of the seat. Administrators and the person get an email at 80% and at 100%.')}</p>
      <form className="mp-form mp-inline" onSubmit={event => { event.preventDefault(); if (value !== null) void save(value); }}>
        <label>{t('员工', 'Employee')}<select value={chosen.id} onChange={event => setWho(event.target.value)}>
          {holders.map(person => <option key={person.id} value={person.id}>{person.name || person.email}{limitOf(person.id) === undefined ? '' : `（${count(limitOf(person.id)!)}）`}</option>)}
        </select></label>
        <label>{t('每月积分', 'Credits a month')}<input inputMode="numeric" value={text} placeholder={count(current ?? seat.credits)} onChange={event => setText(event.target.value)} /></label>
        <button className="mp-button mp-main" disabled={tools.busy || value === null}>{t('保存', 'Save')}</button>
      </form>
      {current !== undefined && <button type="button" className="mp-link" disabled={tools.busy} onClick={() => void save(null)}>{t(`取消 ${chosen.name || chosen.email} 的上限`, `Remove the limit of ${chosen.name || chosen.email}`)}</button>}
    </Card>
  );
}

export function Models({ plans, models }: { plans: Pick<AiPlan, 'id' | 'name'>[]; models: AiModel[] }) {
  const { t } = useLang();
  const level = (id: string) => plans.findIndex(plan => plan.id === id);
  if (!models.length) return null;
  return (
    <Card wide title={t('现在能用的模型', 'Models you can use now')}>
      <Table label={t('现在能用的模型', 'Models you can use now')} rows={models} id={model => model.id} columns={[
        { name: t('模型', 'Model'), cell: model => <b>{model.name}</b> },
        { name: t('用途', 'For'), cell: model => model.kind === 'image' ? t('生成图片', 'Images') : t('对话和写作', 'Chat and writing') },
        { name: t('哪些档位能用', 'Included in'), cell: model => plans.filter((_, n) => n >= level(model.from)).map(plan => plan.name).join(t('、', ', ')) },
      ]} />
      <p className="mp-small">{t('模型会随供应情况增减，以这里为准。', 'Models come and go with availability. This list is always current.')}</p>
    </Card>
  );
}
