import type { SubmitEvent } from 'react';
import type { AdminPlan, Person, PlanId } from './api';
import { contactHref, planIds as assignable, planName, stateName } from './text';
import type { Page, StaffActions } from './types';
import { Badge, Card, None, Table, useLang, type Column } from './ui';

type Row = { id: string; name?: string; email?: string; person?: Person };

type Props = {
  plans: Partial<Record<PlanId, AdminPlan>>;
  people: Person[] | null;
  /** Leave out where cloud Macs are not part of the page; `allowed` is missing while access is not available. */
  mac?: { allowed?: string[] };
  tools: Page;
  actions: StaffActions;
  /** Filled in to start with. */
  email?: string;
};

/** Seats and accounts of the employees, for the plans it is given. */
export default function StaffDesk({ plans: given, mac, people, tools, actions, email }: Props) {
  const { lang, t } = useLang();
  const planIds = assignable.filter(id => given[id]);
  const plans = given as Record<PlanId, AdminPlan>;
  const free = (id: PlanId) => plans[id].active && plans[id].seats.length < plans[id].plan.seats;
  const open = planIds.filter(free);
  const access = mac?.allowed;
  // A seat's id is the employee's account id, so both lists describe the same people.
  const rows = new Map<string, Row>();
  for (const person of people ?? []) rows.set(person.id, { ...person, person });
  for (const id of planIds) for (const seat of plans[id].seats) if (!rows.has(seat.id)) rows.set(seat.id, seat);

  const invite = (plan: PlanId, email: string) => tools.act(
    () => actions.invite(plan, email),
    email === plans[plan].email ? t('席位已分给你，在 VPN 页获取配置。', 'The seat is yours. Get your configuration on the VPN page.') : t(`已给 ${email} 留出席位。对方登录门户接受后生效。`, `A seat is reserved for ${email}. It starts once they sign in here and accept.`),
    error => error.status === 404 ? t('没有找到这个员工。只能邀请企业里已有的、没有停用的账号。', 'No such employee. You can only invite existing accounts that are not disabled.')
      : error.status === 409 ? t('没有邀请成功：对方可能已有席位，或者席位已满。', 'Not invited: they may already have a seat, or all seats are taken.') : undefined,
  );
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await invite(data.get('plan') as PlanId, String(data.get('email')).trim())) form.reset();
  }
  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const person = { name: String(data.get('name')).trim(), email: String(data.get('email')).trim(), role: data.get('role') as 'admin' | 'member' };
    if (await tools.act(
      () => actions.create!(person),
      t(`${person.name} 的账号已建好，设置密码的链接发到了 ${person.email}，7 天内有效。过期了让对方在登录页点“忘记密码”。`, `The account of ${person.name} is ready. A link to set a password was sent to ${person.email} and works for 7 days. After that, they can choose “Forgot your password?” on the sign-in page.`),
      error => error.status === 400 ? t('没有新建：这个邮箱已经在企业里了。', 'Not created: this email address is already in your company.') : undefined,
    )) form.reset();
  }
  const label = (row: Row) => row.name ?? row.email ?? '';
  async function revoke(plan: PlanId, row: Row) {
    if (await tools.ask({
      title: t(`撤销 ${label(row)} 的席位？`, `Revoke the seat of ${label(row)}?`),
      body: t(`对方将不能再使用${planName(plan, lang)}，席位会空出来。`, `They can no longer use ${planName(plan, lang)}, and the seat becomes free.`),
      action: t('撤销席位', 'Revoke seat'),
    })) await tools.act(() => actions.revoke(plan, row.id), t('席位已撤销。', 'The seat has been revoked.'));
  }
  async function disable(row: Row) {
    if (await tools.ask({
      title: t(`停用 ${label(row)} 的账号？`, `Disable the account of ${label(row)}?`),
      body: t('对方不能再登录，VPN 席位会一起撤销，Mac 授权也会取消。', 'They can no longer sign in. Their VPN seats and Mac access are removed too.'),
      action: t('停用账号', 'Disable account'),
    })) await tools.act(async () => {
      // Access first: if a step fails, nobody is left disabled but still connected.
      for (const plan of planIds) if (plans[plan].seats.some(seat => seat.id === row.id)) await actions.revoke(plan, row.id);
      if (access?.includes(row.id)) await actions.allowMac(row.id, false);
      await actions.disable(row.id);
    }, t('账号已停用。', 'The account has been disabled.'));
  }
  const small = (text: string, action: () => void, name: string) =>
    <button type="button" className="mp-button" disabled={tools.busy} aria-label={`${text} ${name}`} onClick={action}>{text}</button>;

  const columns: Column<Row>[] = [
    { name: t('员工', 'Employee'), cell: row => <><b>{row.name ?? <None />}</b><small>{row.email}</small></> },
    ...(people ? [{ name: t('账号', 'Account'), cell: ({ person }: Row) => !person ? <None /> : person.status === 'inactive' ? stateName('inactive', t)
      : person.role === 'admin' ? t('管理员', 'Administrator') : t('员工', 'Employee') }] : []),
    ...planIds.map(plan => ({ name: planName(plan, lang), cell: (row: Row) => {
      const seat = plans[plan].seats.find(item => item.id === row.id);
      if (seat) return <span className="mp-actions-left"><Badge good={seat.status === 'assigned'}>{stateName(seat.status, t)}</Badge>{small(t('撤销席位', 'Revoke seat'), () => revoke(plan, row), label(row))}</span>;
      return row.person?.status === 'active' && (row.person.role === 'member' || plans[plan].seat) && free(plan)
        ? small(t('分配席位', 'Assign seat'), () => void invite(plan, row.person!.email), label(row)) : '—';
    } })),
    ...(access ? [{ name: t('云端 Mac', 'Cloud Mac'), cell: (row: Row) => {
      const allowed = access.includes(row.id);
      if (!allowed && (row.person?.role !== 'member' || row.person.status !== 'active')) return row.person?.role === 'admin' ? t('可以使用', 'Allowed') : '—';
      return small(allowed ? t('取消授权', 'Remove access') : t('授权使用', 'Allow'), () => void tools.act(
        () => actions.allowMac(row.id, !allowed),
        allowed ? t('已取消授权，正在使用的连接会断开。', 'Access removed. Open connections are closed.') : t('已授权。对方登录门户就能开机，用的是企业的小时数。', 'Allowed. They can start Macs from this portal, using the company’s hours.'),
      ), label(row));
    } }] : []),
    ...(people ? [{ name: t('操作', 'Action'), cell: (row: Row) => row.person?.role === 'member' && row.person.status === 'active'
      ? small(t('停用账号', 'Disable account'), () => void disable(row), label(row)) : '—' }] : []),
  ];
  return (
    <div className="mp-grid">
      <Card wide title={t('员工', 'Employees')} action={
        <span className="mp-small">{planIds.map(id => `${planName(id, lang)} ${plans[id].seats.length} / ${plans[id].plan.seats}`).join(' · ')}</span>
      }>
        {rows.size ? <Table label={t('员工', 'Employees')} rows={[...rows.values()]} id={row => row.id} columns={columns} /> : <p className="mp-empty">{t('还没有分配席位。', 'No seats have been assigned.')}</p>}
        {mac && !access && <p className="mp-small">{t('开通云端 Mac 后，可以在这里授权员工使用。', 'Once you have a cloud Mac, you can allow employees to use it here.')}</p>}
      </Card>
      {people && actions.create && <Card wide title={t('新建员工账号', 'Create an employee account')}>
        <p>{t('对方会收到邮件，点里面的链接设置密码后就能登录。管理员可以充值、购买和管理员工，员工只能用分给自己的服务。', 'They get an email with a link to set a password, and can then sign in. Administrators can top up, buy and manage employees. Employees only use what is given to them.')}</p>
        <form className="mp-form mp-inline mp-new" onSubmit={create}>
          <label>{t('姓名', 'Name')}<input name="name" pattern=".*\S.*" autoComplete="off" required /></label>
          <label>{t('邮箱', 'Email')}<input type="email" name="email" autoComplete="off" required /></label>
          <label>{t('身份', 'Role')}<select name="role"><option value="member">{t('员工', 'Employee')}</option><option value="admin">{t('管理员', 'Administrator')}</option></select></label>
          <button className="mp-button" disabled={tools.busy}>{t('新建账号', 'Create account')}</button>
        </form>
      </Card>}
      {planIds.length > 0 && <Card wide title={t('邀请员工使用 VPN', 'Invite an employee to the VPN')}>
        {open.length ? <>
          <p>{t('员工要先有企业账号。待接受的邀请也占用席位。', 'The employee needs a business account first. Pending invitations also take a seat.')}</p>
          <form className="mp-form mp-inline" onSubmit={submit}>
            <label>{t('员工邮箱', 'Employee email')}<input type="email" name="email" key={email} defaultValue={email} autoComplete="off" required /></label>
            <label>{t('套餐', 'Plan')}<select name="plan">{open.map(id => <option key={id} value={id}>{planName(id, lang)}</option>)}</select></label>
            <button className="mp-button mp-main" disabled={tools.busy}>{t('邀请', 'Invite')}</button>
          </form>
        </> : <>
          <p>{t('现在没有空席位可以分配。', 'There are no free seats to assign.')}</p>
          <button type="button" className="mp-link" onClick={() => tools.go({ view: 'vpn' })}>{t('查看 VPN 套餐', 'View VPN plans')} →</button>
        </>}
        {!people && <a className="mp-link" href={contactHref(lang)}>{t('员工还没有企业账号？联系我们', 'No business account for an employee yet? Contact us')} →</a>}
      </Card>}
    </div>
  );
}
