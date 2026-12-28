import { useRef, useState, type SubmitEvent } from 'react';
import type { Locale } from '../../config/site';
import { selfService, startLink } from '../../data/apply';
import { enterpriseServices, VPN_PRICE_FROM } from '../../data/enterprise';
import { money, planIds, planName } from './text';
import type { Person, PlanId, Seat } from './types';
import { Badge, Card, Lang, Table, useLang } from './ui';
import { Guide, usePage } from './usePage';
import './demo.css';

const dedicated = enterpriseServices.find(service => service.id === 'dedicated-vpn')!;

export default function VpnDemo({ locale }: { locale: Locale }) {
  const [round, setRound] = useState(0);
  return <Lang.Provider value={locale}><Demo key={round} restart={() => setRound(round + 1)} /></Lang.Provider>;
}

type State = { plan: PlanId; seats: number; open: boolean; people: Person[]; taken: Seat[] };

function Demo({ restart }: { restart: () => void }) {
  const { lang, t } = useLang();
  const [state, setState] = useState<State>(() => ({
    plan: 'team-vpn', seats: 3, open: false, taken: [],
    people: [
      { id: 'admin', name: t('你', 'You'), email: 'you@example.com', admin: true },
      ...['A', 'B', 'C'].map(letter => ({ id: letter, name: t(`员工 ${letter}`, `Employee ${letter}`), email: `${letter.toLowerCase()}@example.com` })),
    ],
  }));
  const latest = useRef(state);
  const change = (next: Partial<State>) => setState(latest.current = { ...latest.current, ...next });
  const { tools, status, dialog, clear } = usePage();
  const { plan, open, people, taken } = state;
  const team = plan === 'team-vpn';
  const [count, setCount] = useState(String(state.seats));
  const seats = team ? Number(count) : dedicated.seats;
  const valid = Number.isSafeInteger(seats) && seats >= 1 && seats <= 999;
  const cost = money((team ? VPN_PRICE_FROM * seats : dedicated.monthly.AUD) * 100);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!valid) return;
    change({ open: true, seats });
    tools.say(t(`${seats} 个席位已经放进来了，接着往下走。`, `${seats === 1 ? '1 seat is' : `${seats} seats are`} in. Carry on below.`));
  }
  function invite(email: string) {
    const person = people.find(one => one.email === email.trim().toLowerCase() && !one.admin && !one.inactive);
    if (!person) return tools.say(t('没有这个员工，请填表格里的员工邮箱。', 'No such employee. Use an employee’s address from the table.'), true);
    if (taken.length >= state.seats || taken.some(seat => seat.id === person.id)) return tools.say(t('没有邀请成功：对方已经有席位，或者席位满了。', 'Not invited: they already have a seat, or all seats are taken.'), true);
    change({ taken: [...taken, { ...person, status: 'invited' }] });
    tools.say(t(`给 ${person.name} 留出了一个席位，对方接受后生效。`, `A seat is reserved for ${person.name}. It starts once they accept.`));
  }
  function accept(seat: Seat) {
    change({ taken: taken.map(one => one.id === seat.id ? { ...one, status: 'assigned' } : one) });
    tools.say(t(`${seat.name} 接受了，席位生效。`, `${seat.name} has accepted, and the seat is active.`));
  }
  async function release(person: Person, leaving: boolean) {
    if (!await tools.ask(leaving ? {
      title: t(`停用 ${person.name} 的账号？`, `Disable the account of ${person.name}?`),
      body: t('对方不能再用 VPN，席位会空出来。', 'They can no longer use the VPN, and the seat becomes free.'),
      action: t('停用账号', 'Disable account'),
    } : {
      title: t(`撤销 ${person.name} 的席位？`, `Revoke the seat of ${person.name}?`),
      body: t(`对方不能再用${planName(plan, lang)}，账号还在，席位会空出来。`, `They can no longer use ${planName(plan, lang)}. The account stays, and the seat becomes free.`),
      action: t('撤销席位', 'Revoke seat'),
    })) return;
    const now = latest.current;
    change({ taken: now.taken.filter(seat => seat.id !== person.id), people: leaving ? now.people.map(one => one.id === person.id ? { ...one, inactive: true } : one) : now.people });
    tools.say(leaving ? t('账号停用了。', 'The account is disabled.') : t('席位撤销了。', 'The seat is revoked.'));
  }

  const waiting = taken.find(seat => seat.status === 'invited');
  const disabled = people.findLast(person => person.inactive);
  const step = !open ? 0 : waiting ? 2 : disabled ? 4 : taken.length ? 3 : 1;
  const guide: [string, string][] = [
    [t('先选套餐', 'Choose a plan'), t('团队套餐按人数买席位，专属套餐按网关算。这里不收钱，也不会提交申请。', 'The team plan is priced by the seat, the dedicated one by the gateway. Nothing is charged here, and no application is sent.')],
    [t('邀请第一位员工', 'Invite your first employee'), t('邮箱已经填好，点“邀请”就行。', 'The email address is filled in, so just press Invite.')
      + (selfService ? '' : t('这个后台还没开放自助使用，先看席位怎么算。', ' You cannot use this desk yourself yet, so watch how the seats are counted.'))],
    [t(`等${waiting?.name} 接受`, `Waiting for ${waiting?.name}`), t('待接受的邀请也占一个席位。现在换到员工那边，接受邀请。', 'A pending invitation takes a seat too. Now switch sides and accept it as the employee.')],
    [t('有人离职，就停用账号', 'Someone leaves? Disable the account'), t('在表格里点“停用账号”，看看席位会怎样。', 'Press Disable account in the table and see what happens to the seat.')],
    [t(`${disabled?.name} 已停用，席位收回来了`, `${disabled?.name} is disabled and the seat is free`), t('对方不能再用 VPN，空出来的席位可以分给别人。', 'They can no longer use the VPN. The free seat can go to someone else.')],
  ];
  const [title, text] = guide[step];
  const next = people.find(person => !person.admin && !person.inactive && !taken.some(seat => seat.id === person.id));
  const start = startLink(lang, plan);
  const small = (label: string, person: Person, onClick: () => void) => <button type="button" className="dm-button" aria-label={`${label} ${person.name}`} onClick={onClick}>{label}</button>;

  return (
    <div className="dm">
      <Guide label={t('企业 VPN 席位步骤', 'How business VPN seats work')} step={step} title={title} restart={open ? restart : undefined}
        steps={[t('选套餐', 'Choose a plan'), t('邀请员工', 'Invite'), t('员工接受', 'Accept'), t('停用员工', 'Disable'), t('席位收回', 'Seat is free')]}>
        <p>{text}</p>
        {waiting && <button type="button" className="dm-button dm-main" onClick={() => accept(waiting)}>{t(`以${waiting.name} 的身份接受`, `Accept as ${waiting.name}`)}</button>}
        {step === 4 && <>
          <a className="dm-button dm-main" href={start.href}>{start.label} →</a>
          {start.note && <p className="dm-small">{start.note}</p>}
        </>}
      </Guide>
      {!open ? <Card title={t('选套餐', 'Choose a plan')}>
        <form className="dm-form" onSubmit={submit} noValidate>
          <fieldset className="dm-choice">
            <legend>{t('套餐', 'Plan')}</legend>
            <div className="dm-options">
              {planIds.map(id => (
                <label key={id} className="dm-option">
                  <input type="radio" name="plan" checked={id === plan} onChange={() => { clear(); change({ plan: id }); }} />
                  <span><b>{planName(id, lang)}</b><small>{id === 'team-vpn'
                    ? t(`${money(VPN_PRICE_FROM * 100)} / 人 / 月起，共用服务器`, `From ${money(VPN_PRICE_FROM * 100)} per person per month, shared server`)
                    : t(`${money(dedicated.monthly.AUD * 100)} / 网关 / 月，独享服务器和固定 IP`, `${money(dedicated.monthly.AUD * 100)} per gateway per month, your own server and fixed IP`)}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
          {team ? <label className="dm-short">{t('席位数量', 'Number of seats')}
            <input type="number" inputMode="numeric" min={1} max={999} step="1" value={count} onChange={event => setCount(event.target.value)} /></label>
            : <ul className="dm-points">{dedicated.included[lang].map(line => <li key={line}>{line}</li>)}</ul>}
          {valid ? <p>{t('一个月 ', 'One month: ')}<b>{cost}</b>{team && t(' 起', ' or more')}</p> : <p className="dm-warn" role="alert">{t('请填 1 到 999 的整数。', 'Enter a whole number from 1 to 999.')}</p>}
          <button className="dm-button dm-main" disabled={!valid}>{t('用这个套餐往下走', 'Carry on with this plan')}</button>
        </form>
      </Card> : <>
        <Card title={t('邀请员工使用 VPN', 'Invite an employee to the VPN')}>
          {taken.length < state.seats && next ? <form className="dm-form dm-inline" onSubmit={event => { event.preventDefault(); invite(String(new FormData(event.currentTarget).get('email'))); }}>
            <label>{t('员工邮箱', 'Employee email')}<input type="email" name="email" key={next.email} defaultValue={next.email} autoComplete="off" required /></label>
            <button className="dm-button dm-main">{t('邀请', 'Invite')}</button>
          </form> : <p>{t('现在没有空席位，或者没有可以邀请的员工。', 'There is no free seat, or nobody left to invite.')}</p>}
        </Card>
        <Card title={t('员工', 'Employees')} action={<span className="dm-small">{planName(plan, lang)} {taken.length} / {state.seats}</span>}>
          <Table label={t('员工', 'Employees')} rows={people} columns={[
            { name: t('员工', 'Employee'), cell: person => <><b>{person.name}</b><small>{person.email}</small></> },
            { name: t('账号', 'Account'), cell: person => person.inactive ? t('已停用', 'Disabled') : person.admin ? t('管理员', 'Administrator') : t('员工', 'Employee') },
            { name: t('席位', 'Seat'), cell: person => {
              const seat = taken.find(one => one.id === person.id);
              return seat ? <span className="dm-actions"><Badge good={seat.status === 'assigned'}>{seat.status === 'assigned' ? t('已分配', 'Assigned') : t('待接受', 'Invited')}</Badge>{small(t('撤销席位', 'Revoke seat'), person, () => void release(person, false))}</span> : '—';
            } },
            { name: t('操作', 'Action'), cell: person => person.admin || person.inactive ? '—' : small(t('停用账号', 'Disable account'), person, () => void release(person, true)) },
          ]} />
        </Card>
      </>}
      {status}
      {dialog}
    </div>
  );
}
