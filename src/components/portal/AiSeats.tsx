import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { aboutModel, groupModels } from '../../data/ai-models';
import ModelMark from './ModelMark';
import { count, modelsOf, perTerm, priceOf, termName, type AiBought, type AiModel, type AiOverview, type AiPlan, type AiPlanId, type AiSeatActions, type AiSeatRow, type AiTerm } from './ai';
import type { Person } from './api';
import { day, listPrice, money } from './text';
import type { Page } from './types';
import { buyFor, dropPurchase, keepPurchase, keptPurchase, onlyUser } from './purchase';
import { Badge, Card, Table, useLang } from './ui';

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
  const only = onlyUser(people);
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
      <Models plans={plans} models={ai.models} hasSeats={seats.length > 0} />
      <Buy plans={plans} models={ai.models} balance={ai.balanceCents ?? 0} buyer={only && without.includes(only) ? only.id : undefined} tools={tools} actions={actions} />
      <Card wide id="ai-team-seats" title={t('席位', 'Seats')} action={seats.length > 0 && <span className="mp-small">{t(`共 ${seats.length} 个`, `${seats.length} in total`)}{seats.some(seat => !seat.userId) && t(`，${seats.filter(seat => !seat.userId).length} 个没分配`, `, ${seats.filter(seat => !seat.userId).length} free`)}</span>}>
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
          ...(seats.some(seat => seat.images) ? [{ name: t('图片', 'Images'), number: true, cell: (seat: AiSeatRow) => seat.images ? `${seat.imagesUsed} / ${seat.images}` : t('不含', 'Not included') }] : []),
          { name: t('续费', 'Renewal'), cell: seat => <span className="mp-actions-left">
            <Badge good={seat.autoRenew}>{seat.autoRenew ? t(`${day(seat.paidUntil, lang)} 续 ${money(seat.renewCents)}`, `${money(seat.renewCents)} on ${day(seat.paidUntil, lang)}`) : t(`${day(seat.paidUntil, lang)} 到期`, `Ends ${day(seat.paidUntil, lang)}`)}</Badge>
            <button type="button" className="mp-link" disabled={tools.busy} onClick={() => void renewal(seat, !seat.autoRenew)}>{seat.autoRenew ? t('不再续费', 'Do not renew') : t('恢复续费', 'Renew again')}</button>
          </span> },
          ...(seats.some(seat => seat.upgrades.length) ? [{ name: t('升级', 'Upgrade'), cell: (seat: AiSeatRow) => seat.upgrades.length ? (
            <select aria-label={t('升级这个席位', 'Upgrade this seat')} value="" disabled={tools.busy} onChange={event => {
              const option = seat.upgrades.find(item => item.plan === event.target.value);
              if (option) void upgrade(seat, option.plan, option.cents);
            }}>
              <option value="">{t('选择档位', 'Choose a plan')}</option>
              {seat.upgrades.map(item => <option key={item.plan} value={item.plan}>{plans.find(plan => plan.id === item.plan)?.name}（{money(item.cents)}）</option>)}
            </select>
          ) : t('已是最高档', 'Highest plan') }] : []),
        ]} /> : <p className="mp-empty">{t('还没有席位。买了之后在这里分给员工。', 'No seats yet. Buy some, then give them to employees here.')}</p>}
        <p>{t('员工怎么用：用自己的账号登录这个门户，打开「AI」页，选好模型就能对话，不用装软件。', 'How employees use it: they sign in to this portal with their own account, open the AI page, choose a model and start chatting. Nothing to install.')} <button type="button" className="mp-link" onClick={() => tools.go({ view: 'ai' })}>{t('打开 AI 对话', 'Open AI chat')} →</button></p>
        <ul className="mp-points mp-small">
          <li>{t('席位先从余额扣款再开通，余额不够就不开通，也不会欠费。', 'Seats are paid from your balance before they open. If it does not cover them, nothing opens and nothing is owed.')}</li>
          <li>{t('到期时余额不够，这个席位就停用，员工和密钥马上不能用。', 'If your balance does not cover a renewal, that seat ends and the employee and their keys stop at once.')}</li>
          <li>{t('不再续费的席位用到到期日，不退款。想换低一档，先不续费，到期后再买新的。', 'A seat that is not renewed works until its end date, without a refund. For a smaller plan, let it end and buy a new one.')}</li>
          <li>{t('年付席位每个月发一次积分，用不完不结转。', 'Yearly seats get their credits month by month. Unused credits do not carry over.')}</li>
        </ul>
      </Card>
      <Limits ai={ai} people={active} tools={tools} actions={actions} />
    </div>
  );
}

/** Buying on one screen: the plan, how many people, the total, one button. */
function Buy({ plans, models, balance, buyer, tools, actions }: { plans: AiPlan[]; models: AiModel[]; balance: number; /** Whoever gets a single seat at once. */ buyer?: string; tools: Page; actions: AiSeatActions }) {
  const { t } = useLang();
  const [kept] = useState(() => keptPurchase()?.ai && keptPurchase());
  const [id, setId] = useState<AiPlanId>(kept?.ai?.plan ?? 'plus');
  const [term, setTerm] = useState<AiTerm>(kept?.ai?.term ?? 'month');
  const [seats, setSeats] = useState(kept?.seats ?? 1);
  const plan = plans.find(item => item.id === id) ?? plans[0];
  const unit = plan ? priceOf(plan, term) : 0;
  const total = unit * seats;
  const missing = Math.max(0, total - balance);
  const buy = () => {
    // Forgotten first: whatever happens, it is not sent a second time by itself.
    dropPurchase();
    const give = buyer && seats === 1 ? (bought: AiBought) => actions.assign(bought.seats[0], buyer) : undefined;
    let mine = false;
    return tools.act(async () => { mine = await buyFor(() => actions.buy(plan!.id, term, seats, unit), give); }, () => mine
      ? t('席位已开通，已经分给你。打开「AI 对话」就能用。', 'Your seat is open and already yours. Open AI chat to start.')
      : t(`${seats} 个席位已开通，在下面分给员工。`, `${seats} ${seats === 1 ? 'seat is' : 'seats are'} open. Give them to employees below.`));
  };
  // Paid for this just now: finish what the button said.
  const resumed = useRef(false);
  useEffect(() => {
    if (!kept?.paid || !plan || missing || tools.busy || resumed.current) return;
    resumed.current = true;
    void buy();
  }, [plan, missing, tools.busy]);
  if (!plan) return null;
  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!missing) return void buy();
    keepPurchase({ ai: { plan: plan!.id, name: plan!.name, term }, seats, missingCents: missing });
    tools.go({ view: 'topups' });
  }
  const step = (by: number) => setSeats(now => Math.min(50, Math.max(1, now + by)));
  return (
    <form id="ai-plan-options" className="mp-card mp-wide mp-buy" onSubmit={submit}>
      <header><h2>{t('选一个档位', 'Choose a plan')}</h2><p>{t('一个席位给一位员工用。', 'One seat is for one employee.')}</p></header>
      <div className="mp-tabs" role="group" aria-label={t('付款周期', 'Billing')}>
        {(['month', 'year'] as const).map(value => <button key={value} type="button" aria-pressed={value === term} onClick={() => setTerm(value)}>{termName(value, t)}</button>)}
      </div>
      <div className="mp-choices mp-ai-plans">{plans.map(item => (
          <button key={item.id} type="button" className="mp-choice-card" aria-pressed={item.id === plan.id} onClick={() => setId(item.id)}>
            <span className="mp-choice-name"><b>{item.name}</b></span>
            <span className="mp-choice-price"><strong>{listPrice(priceOf(item, term))}</strong> {term === 'year' ? t('/ 年', 'a year') : t('/ 月', 'a month')}</span>
            <span>{t(`每月 ${count(item.credits)} 积分`, `${count(item.credits)} credits a month`)}{item.images > 0 && t(`，最多 ${item.images} 张图`, `, up to ${item.images} images`)}</span>
            <small>{t('可用模型：', 'Models: ')}</small>
            <span className="mp-plan-models"><PlanModels plan={item} plans={plans} models={models} /></span>
          </button>
      ))}</div>
      <div className="mp-people">
        <span><b id="ai-seats">{t('几个人用', 'How many people?')}</b><small>{t('每人一个席位，积分各用各的', 'One seat each, with its own credits')}</small></span>
        <span className="mp-stepper" role="group" aria-labelledby="ai-seats">
          <button type="button" aria-label={t('减少一人', 'One fewer')} disabled={seats <= 1} onClick={() => step(-1)}>−</button>
          <output aria-live="polite">{seats}</output>
          <button type="button" aria-label={t('增加一人', 'One more')} disabled={seats >= 50} onClick={() => step(1)}>+</button>
        </span>
      </div>
      <dl className="mp-sum">
        <div><dt>{term === 'year' ? t('每年合计', 'Total per year') : t('每月合计', 'Total per month')}</dt><dd>{money(total)}</dd></div>
        <div><dt>{t('现在余额', 'Your balance')}</dt><dd>{money(balance)}</dd></div>
        {missing > 0 && <div><dt>{t('还差', 'Still needed')}</dt><dd className="mp-missing">{money(missing)}</dd></div>}
      </dl>
      <button className="mp-button mp-main mp-big" disabled={tools.busy}>{missing ? t(`充值并开通，还差 ${money(missing)}`, `Top up and open, ${money(missing)} to go`) : t(`开通 ${seats} 个 ${plan.name}，扣 ${money(total)}`, `Open ${seats} ${plan.name} for ${money(total)}`)}</button>
      <p className="mp-small">{missing ? t('钱到账后自动开通，不用再点。', 'It opens by itself once the money arrives.') : t('付完马上能用。', 'It works as soon as you pay.')} {t('到期从余额自动续费，随时可以关掉。', 'It renews from your balance, and you can turn that off any time.')}</p>
    </form>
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

/** Every plan also has the models of the ones below it, so it names only what it adds. */
function PlanModels({ plan, plans, models }: { plan: AiPlan; plans: AiPlan[]; models: AiModel[] }) {
  const { t } = useLang();
  const below = plans[plans.indexOf(plan) - 1];
  const known = below ? modelsOf(below.id, plans, models) : [];
  const added = modelsOf(plan.id, plans, models).filter(model => !known.includes(model));
  return <>
    {below && <span>{added.length ? t(`${below.name} 的全部，另加：`, `All of ${below.name}, plus:`) : t(`和 ${below.name} 一样`, `Same as ${below.name}`)}</span>}
    {added.map(model => <span key={model.id}><ModelMark id={model.id} />{model.name}</span>)}
  </>;
}

function Models({ plans, models, hasSeats }: { plans: AiPlan[]; models: AiModel[]; hasSeats: boolean }) {
  const { lang, t } = useLang();
  const included = (model: AiModel) => plans.filter(plan => modelsOf(plan.id, plans, [model]).length);
  const available = plans.length ? models.filter(model => included(model).length) : models;
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });
  return (
    <Card wide title={t('支持的大模型', 'Available models')} action={<div className="mp-actions-left">
      {plans.length > 0 && <button type="button" className="mp-link" onClick={() => jump('ai-plan-options')}>{t('套餐与价格', 'Plans and pricing')}</button>}
      {hasSeats && <button type="button" className="mp-link" onClick={() => jump('ai-team-seats')}>{t('管理席位', 'Manage seats')}</button>}
    </div>}>
      {!available.length && <p>{t('暂时没有可展示的模型。', 'No models are listed at the moment.')}</p>}
      <div className="mp-models">{groupModels(available).map(group => (
        <section key={group.id}><h3>{group[lang]}</h3>
          <ul>{group.models.map(model => (
            <li key={model.id}>
              <b><ModelMark id={model.id} />{model.name}</b>
              <span>{aboutModel(model)[lang]}</span>
              {plans.length > 0 && <small>{included(model).length === plans.length ? t('全部套餐', 'All plans') : included(model).map(plan => plan.name).join(' / ')}</small>}
            </li>
          ))}</ul>
        </section>
      ))}</div>
    </Card>
  );
}
