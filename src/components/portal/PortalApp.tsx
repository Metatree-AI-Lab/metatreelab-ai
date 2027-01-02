import { useCallback, useEffect, useRef, useState, type SubmitEvent, type ReactNode } from 'react';
import { localizedHref, type Locale } from '../../config/site';
import { guestProductFromPortal, guestPurchaseHref } from '../../data/guest-purchase';
import type { AiOverview } from './ai';
import { AiSeatsView, AiView, UsageView } from './AiViews';
import { ApiError, client, fetchFile, notOpen, streamer, type AdminPlan, type Billing, type BalancePage, type Macs, type MemberPlan, type Person, type PlanId, type Request, type Booking, type MacAccess, type MacRun, type MacStatus, type Me, type Stream } from './api';
import { withConsent } from './actions';
import { emailProblem, endedBy, endedText, origin, refusedText, type Ended } from './account';
import { Ledger } from './ledger';
import { clearOrder } from './payment';
import { forgetPurchase } from './purchase';
import { changedAccount, clearSession, readSession, saveSession, signOut as leave, watchSession, type Session } from './session';
import { errorText } from './errors';
import { allPlans, isPersonal, money, personalIds, planIds } from './text';
import { Lang, useConfirm, useLang } from './ui';
import type { Admin, Go, Tools } from './types';
import { AuthShell, Field, FormNote, Other, PasswordInput } from './AuthShell';
import BasicView from './BasicView';
import AiSetupView from './AiSetupView';
import BillingView from './BillingView';
import { saveFile } from './billing';
import { Icon } from './Icon';
import Frame, { type Account, type MenuGroup } from './Frame';
import InviteView, { type SignedIn } from './InviteView';
import { ConsentText } from './Consent';
import MacsView from './MacsView';
import MemberView from './MemberView';
import Overview from './Overview';
import ProxyPayView from './ProxyPay';
import type { ProxyOverview } from './proxy-pay';
import { ChangeView, ForgotView, SetView } from './PasswordViews';
import RegisterView from './RegisterView';
import SettingsView from './SettingsView';
import SpeedView from './SpeedView';
import SpendingView from './SpendingView';
import StaffView from './StaffView';
import StatusView from './StatusView';
import TopUpsView from './TopUpsView';
import { lastDays } from './usage';
import VpnView from './VpnView';
import './portal.css';
import './portal-look.css';
import './portal-phone.css';

/** How the menu is ordered. */
const groups: { zh?: string; en?: string; ids: string[] }[] = [
  { ids: ['overview'] },
  { zh: '服务', en: 'Services', ids: ['vpn', 'speed', 'ai-seats', 'ai', 'proxy-pay', 'ai-setup', 'macs'] },
  { zh: '公司', en: 'Company', ids: ['staff', 'usage'] },
  { zh: '费用', en: 'Money', ids: ['topups', 'spending', 'billing'] },
  { ids: ['settings', 'status'] },
];
const views = {
  overview: { zh: '总览', en: 'Overview', show: Overview },
  vpn: { zh: 'VPN', en: 'VPN', show: VpnView },
  staff: { zh: '员工', en: 'Employees', show: StaffView },
  macs: { zh: '云端 Mac', en: 'Cloud Mac', show: MacsView },
  'ai-setup': { zh: '协助开通账号', en: 'Account setup', show: AiSetupView },
  'ai-seats': { zh: 'AI 大模型', en: 'AI Models', show: AiSeatsView },
  ai: { zh: 'AI 对话', en: 'AI chat', show: AiView },
  'proxy-pay': { zh: '订阅代买', en: 'Subscription concierge', show: ProxyPayView },
  usage: { zh: '用量', en: 'Usage', show: ({ company, tools }: Admin) => <UsageView company={company} tools={tools} /> },
  speed: { zh: 'VPN 测速', en: 'VPN speed', show: SpeedView },
  spending: { zh: '消费', en: 'Spending', show: SpendingView },
  topups: { zh: '充值', en: 'Top-ups', show: TopUpsView },
  billing: { zh: '发票和账单', en: 'Billing', show: BillingView },
  status: { zh: '服务状态', en: 'Service status', show: StatusView },
};
type View = keyof typeof views;
/** One line under the title: what the page is for. */
const about: Partial<Record<string, { zh: string; en: string }>> = {
  overview: { zh: '余额、要处理的事和正在用的服务', en: 'Your balance, what needs doing and the services in use' },
  vpn: { zh: '选国家、开通、连接', en: 'Choose a country, open and connect' },
  speed: { zh: '看你到每个国家的 VPN 有多快，帮你选国家', en: 'See how fast the VPN in each country is for you, and pick one' },
  'ai-seats': { zh: '按用途选模型，查看支持它的套餐', en: 'Find a model for your work and see which plans include it' },
  'proxy-pay': { zh: '先选月预算，再选产品和套餐。我们每月用你的企业余额为你的账号购买订阅。', en: 'Choose a monthly budget, then a product and plan. We pay the provider for you from your company balance.' },
  macs: { zh: '小时数、开机连接和使用记录', en: 'Hours, starting and connecting, and past sessions' },
  staff: { zh: '新建账号，分配和收回席位', en: 'Create accounts, assign seats and take them back' },
  usage: { zh: '谁用了什么、用了多少', en: 'Who used what, and how much' },
  topups: { zh: '给余额充值，查看到账记录', en: 'Add to your balance and see what has arrived' },
  spending: { zh: '余额花在了哪里', en: 'Where your balance went' },
  billing: { zh: '收据、发票、月结单和开票资料', en: 'Receipts, invoices, statements and billing details' },
  settings: { zh: '账号、密码和语言', en: 'Account, password and language' },
  status: { zh: '各地区现在能不能用', en: 'Whether each location is working' },
};

/** The session, after dropping what this tab still holds of another account: its open payment and its unfinished purchase. */
function settled(session: Session): Session {
  if (!changedAccount(session.token)) return session;
  clearOrder();
  forgetPurchase();
  const query = new URLSearchParams(location.search);
  for (const name of ['paid', 'via', 'cancelled']) query.delete(name);
  history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
  return session;
}

function useQuery(): [URLSearchParams, Go, () => void] {
  const [query, setQuery] = useState(() => new URLSearchParams(location.search));
  const sync = useCallback(() => setQuery(new URLSearchParams(location.search)), []);
  useEffect(() => {
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, [sync]);
  const go = useCallback<Go>((next, replace = false) => {
    const url = '?' + new URLSearchParams(next);
    history[replace ? 'replaceState' : 'pushState'](null, '', url);
    setQuery(new URLSearchParams(url));
    if (!replace) scrollTo(0, 0);
  }, []);
  return [query, go, sync];
}

export default function PortalApp({ locale, api }: { locale: Locale; api: string }) {
  return <Lang.Provider value={locale}><Portal api={api} /></Lang.Provider>;
}

const signIn = (api: string, lang: Locale, email: unknown, password: unknown) =>
  client(api)<SignedIn>('/business/auth/login', 'POST', { email, password, ...origin(lang) });

/** Pages opened from an email, with a token that works once. */
const linked = ['set-password', 'accept-invite'];

function Portal({ api }: { api: string }) {
  const { lang, t } = useLang();
  const [[session, ended], setState] = useState<[Session | null, Ended]>(() => {
    const saved = readSession();
    return saved === 'expired' ? [null, 'expired'] : [saved && settled(saved), null];
  });
  const [query, go, sync] = useQuery();
  // Customers with an account, signed in or timed out, stay here.
  const [legacyPurchase] = useState(() => session || ended ? undefined : guestProductFromPortal(query));
  useEffect(() => {
    if (legacyPurchase) location.replace(guestPurchaseHref(lang, legacyPurchase));
  }, [lang, legacyPurchase]);
  const show = useCallback((next: Session) => { setState([settled(next), null]); sync(); }, [sync]);
  /** With `token`, only that session ends. Another tab may have signed in again since, and then this one follows. */
  const end = useCallback((why: Ended, token?: string) => {
    const saved = token ? readSession() : null;
    if (saved && saved !== 'expired' && saved.token !== token) return show(saved);
    clearSession();
    setState([null, why]);
  }, [show]);
  const begin = ({ accessToken, expiresIn }: SignedIn) => show(saveSession({ token: accessToken, expiresAt: Date.now() + expiresIn * 1000 }));
  // Kept here only, so the token is not left in the address or the history.
  const [token] = useState(() => linked.includes(query.get('view') ?? '') ? query.get('token') ?? '' : '');
  useEffect(() => { if (query.has('token')) go({ view: query.get('view') ?? '' }, true); }, [query, go]);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => end('expired', session.token), Math.min(session.expiresAt - Date.now(), 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [session, end]);

  // Every tab shows the same account, and none after signing out in one of them.
  const asked = query.get('view');
  useEffect(() => watchSession(() => {
    const saved = readSession();
    const next = saved === 'expired' ? null : saved;
    if (next?.token === session?.token) return;
    // Someone filling in the registration keeps what they typed.
    if (next) { if (session || asked !== 'register') show(next); }
    else setState([null, session!.expiresAt <= Date.now() ? 'expired' : 'elsewhere']);
  }), [session, asked, show]);

  // A link from the email works whoever is signed in.
  const page = asked === 'set-password' ? 'set' : asked === 'accept-invite' ? 'invite' : session ? (asked === 'password' ? 'password' : 'portal')
    : asked === 'register' ? 'register' : asked === 'forgot-password' ? 'forgot' : 'login';
  useEffect(() => {
    const titles = {
      set: t('设置密码', 'Set your password'), invite: t('接受邀请', 'Accept invitation'), password: t('修改密码', 'Change password'), register: t('注册账号', 'Create an account'),
      forgot: t('设置或重置密码', 'Set or reset your password'), login: t('登录', 'Sign in'), portal: '',
    };
    if (titles[page]) document.title = titles[page] + ' — ' + t('企业门户', 'Business portal');
  }, [page, lang]);

  // Someone who came to open a plan is led back to it after signing in or topping up.
  const plan = allPlans.find(id => id === query.get('plan'));
  const entry = asked === 'ai-setup' || asked === 'proxy-pay' ? asked : query.get('for');
  const service = entry === 'ai-setup' || entry === 'proxy-pay' ? entry : undefined;
  const companyLight = plan === 'light-vpn' && (asked === 'vpn' || query.get('account') === 'company');
  const wanted: Record<string, string> = plan ? { plan, ...(companyLight ? { account: 'company' } : {}) } : service ? { for: service } : {};
  // A new company has nothing to use until it tops up, so that page comes first.
  async function registered(email: string, password: string) {
    const next = await signIn(api, lang, email, password).catch(() => null);
    go(plan ? { view: 'vpn', plan } : service ? { view: service } : { view: 'topups', new: '1' }, true);
    if (next) begin(next);
    else end('registered');
  }
  const open = (view: string) => { end(null); go({ view, ...wanted }); };
  const toSignIn = () => { end(null); go(service ? { view: service } : wanted); };
  if (page === 'invite') return (
    <Shell query={query} token={token}>
      <InviteView api={api} token={token} signIn={toSignIn} done={next => { go({ view: 'topups', new: '1' }, true); begin(next); }} />
    </Shell>
  );
  if (page === 'set') return (
    <Shell query={query} token={token}>
      <SetView api={api} token={token} done={() => { go({}, true); end('reset'); }} forgot={() => open('forgot-password')} />
    </Shell>
  );
  if (legacyPurchase) return <p role="status">{t('正在打开安全结账…', 'Opening secure checkout…')}</p>;
  if (!session) return (
    <Shell query={query}>
      {page === 'register' ? <RegisterView api={api} personal={isPersonal(plan) && !companyLight} done={registered} signIn={toSignIn} />
        : page === 'forgot' ? <ForgotView api={api} signIn={toSignIn} />
        : <Login key={ended} api={api} ended={ended} done={next => {
            if (service && asked === 'login') go({ view: service }, true);
            begin(next);
          }} open={open} />}
    </Shell>
  );
  const signOut = () => { void leave(api, session); end(null); go({}, true); };
  if (page === 'password') return (
    <Shell query={query} action={<button type="button" className="mp-link" onClick={signOut}>{t('退出登录', 'Sign out')}</button>}>
      <ChangeView api={api} token={session.token} expired={() => end('expired', session.token)} cancel={() => go({ view: 'settings' })} done={() => { go({}, true); end('changed'); }} />
    </Shell>
  );
  return <Workspace key={session.token} api={api} token={session.token} query={query} go={go} end={end} account={{ switchHref: otherPage(lang, query), signOut }} />;
}

/** The same page in the other language. It opens as a new page, so a token from an email has to go along. */
function otherPage(lang: Locale, query: URLSearchParams, token?: string) {
  const next = new URLSearchParams(query);
  if (token) next.set('token', token);
  return localizedHref('/services/enterprise/portal/', lang === 'zh' ? 'en' : 'zh') + (next.size ? '?' + next : '');
}

function Shell({ query, token, action, children }: { query: URLSearchParams; token?: string; action?: ReactNode; children: ReactNode }) {
  const { lang } = useLang();
  return <AuthShell switchHref={otherPage(lang, query, token)} action={action}>{children}</AuthShell>;
}

function Login({ api, ended, done, open }: { api: string; ended: Ended; done: (session: SignedIn) => void; open: (view: string) => void }) {
  const { lang, t } = useLang();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(() => endedText(ended, t));
  const [wrong, setWrong] = useState<{ field: 'email' | 'password'; text: string }>();
  const good = ended === 'registered' || ended === 'reset' || ended === 'changed';
  const [news, setNews] = useState(good);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    const form = new FormData(target);
    const email = emailProblem(String(form.get('email')), t);
    const missing = email ? { field: 'email' as const, text: email.text }
      : form.get('password') ? undefined : { field: 'password' as const, text: t('请填写密码。', 'Enter your password.') };
    setWrong(missing);
    if (missing) { target.querySelector<HTMLElement>(`[name="${missing.field}"]`)?.focus(); return; }
    setBusy(true);
    setMessage(undefined);
    setNews(false);
    try {
      done(await signIn(api, lang, form.get('email'), form.get('password')));
    } catch (problem) {
      const status = problem instanceof ApiError ? problem.status : -1;
      setMessage(status === 401 || status === 400 ? { text: t('邮箱或密码不对，请检查后再试。', 'The email or password is not correct.') }
        : status === 403 ? refusedText(t, problem instanceof ApiError ? problem.detail.role : undefined) : { text: errorText(problem, t) });
      setBusy(false);
    }
  }
  const error = (field: 'email' | 'password') => (wrong?.field === field ? wrong.text : undefined);
  const typed = () => setWrong(undefined);
  return (
    <main className="mp-login">
      <form className="mp-card" onSubmit={submit} noValidate>
        <header className="mp-auth-head">
          <h1>{t('登录', 'Sign in')}</h1>
          <p>{t('用你注册的账号，或公司给你的账号。', 'Use the account you created, or the one your company gave you.')}</p>
        </header>
        <Field label={t('邮箱', 'Email')} error={error('email')}>
          {props => <input {...props} type="email" name="email" autoComplete="username" placeholder="name@company.com" required onChange={typed} />}
        </Field>
        <Field label={t('密码', 'Password')} error={error('password')}
          aside={<button type="button" className="mp-link" onClick={() => open('forgot-password')}>{t('忘记密码？', 'Forgot password?')}</button>}>
          {props => <PasswordInput {...props} name="password" autoComplete="current-password" placeholder={t('输入密码', 'Enter your password')} required onChange={typed} />}
        </Field>
        <FormNote good={news}>{message && <>{message.text}{message.contact && <> <a className="mp-link" href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a></>}</>}</FormNote>
        <button className="mp-button mp-main" disabled={busy}>{busy ? t('正在登录…', 'Signing in…') : t('登录', 'Sign in')}</button>
        <Other text={t('还没有账号？', 'No account yet?')} action={t('注册新账号', 'Create an account')} onClick={() => open('register')} />
      </form>
    </main>
  );
}

type Extra = Pick<Admin, 'ai' | 'monitor' | 'speed'>;
type Data = { company: string } & Extra & (
  | { basic: { admin: boolean; people: Person[] | null } }
  | { member: Partial<Record<PlanId, MemberPlan>>; macs: Macs | null }
  | { admin: Pick<Admin, 'plans' | 'company' | 'personal' | 'macs' | 'people' | 'billing' | 'proxyPay'> });

function Workspace({ api, token, query, go, end, account }: { api: string; token: string; query: URLSearchParams; go: Go; end: (why: Ended, token?: string) => void; account: Account }) {
  const { lang, t } = useLang();
  const [data, setData] = useState<Data>();
  const [notice, setNotice] = useState<{ text: string; bad: boolean }>();
  const [busy, setBusy] = useState(false);
  const [, setVersion] = useState(0);
  const { ask, dialog } = useConfirm();
  const alive = useRef(true);
  const latest = useRef(0);
  const requestIds = useRef<Record<string, string>>({});
  // Known after the first answer, and never changes.
  const personal = useRef(false);

  // Every request goes through here, so an ended session always returns to the sign-in page.
  const [request] = useState<Request>(() => {
    const send = client(api, token);
    return async <T,>(...args: Parameters<Request>) => {
      try {
        return await send<T>(...args);
      } catch (error) {
        const answered = error instanceof ApiError && (error.code === 'TERMS_NOT_ACCEPTED' || (error.status === 403 && error.code.startsWith('AI_')));
        if (alive.current && error instanceof ApiError && !answered && (error.status === 401 || error.status === 403))
          end(error.status === 401 ? 'expired' : endedBy(await send<Me>('/business/auth/me').catch(() => null)), token);
        throw error;
      }
    };
  });
  // For features this account or this server may not have. Refused or missing means null.
  const optional = useCallback(async <T,>(path: string) => {
    try {
      return await client(api, token)<T>(path);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404 || error.detail.code === 'NOT_OPEN')) return null;
      if (alive.current && error instanceof ApiError && error.status === 401) end('expired', token);
      throw error;
    }
  }, [api, token, end]);
  const [ledger] = useState(() => new Ledger(
    before => request<BalancePage>('/business/balance' + (before ? '?before=' + before : '')),
    () => setVersion(version => version + 1),
  ));

  // Null for an employee who was not given access.
  const loadMacs = useCallback(async (admin: boolean): Promise<Macs | null> => {
    const [macs, access, bookings] = await Promise.all([
      (admin ? request<Macs> : optional<Macs>)('/business/cloud-macs'), optional<MacAccess>('/business/cloud-macs/access'), optional<Booking[]>('/business/cloud-macs/bookings'),
    ]);
    if (!macs) return null;
    // Cleaning after a shutdown takes hours, so runs that ended a moment ago count too.
    const wanted = (run: MacRun) => !['scheduled', 'stopped', 'failed'].includes(run.state) || Date.now() - Date.parse(run.endedAt ?? '') < 6 * 3_600_000;
    return {
      ...macs, access, bookings: bookings ?? [],
      runs: await Promise.all(macs.runs.map(async run =>
        access && wanted(run) ? { ...run, status: await optional<MacStatus>(`/business/cloud-macs/${run.id}/status`) } : run)),
    };
  }, [request, optional]);

  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    const read = (ids: PlanId[]) => Promise.all(ids.map(async id => [id, await request<AdminPlan | MemberPlan>('/business/' + id)] as const));
    let found: Awaited<ReturnType<typeof read>>;
    try {
      found = await read(personal.current ? personalIds : planIds);
    } catch (error) {
      if (!notOpen(error)) throw error;
      const [me, people] = await Promise.all([request<Me>('/business/auth/me'), optional<Person[]>('/business/users')]);
      if (turn === latest.current) setData({ company: me.business?.name ?? '', ai: null, monitor: false, speed: false, basic: { admin: me.role === 'admin', people } });
      return;
    }
    const [, first] = found[0];
    if (first.accountType === 'personal' && !personal.current) {
      personal.current = true;
      found = await read(personalIds);
    } else if (!personal.current) {
      const light = await optional<AdminPlan | MemberPlan>('/business/light-vpn');
      if (light) found.push(['light-vpn', light]);
    }
    const { admin, company } = first;
    // Neither may keep the rest of the portal from loading.
    const [ai, monitor, speed] = await Promise.all([
      optional<AiOverview>('/business/ai').catch(() => undefined),
      optional('/business/monitor/me?' + new URLSearchParams(lastDays(1))).then(Boolean, () => undefined),
      optional('/business/speed').then(Boolean, () => undefined),
    ]);
    const extra = (known?: Data): Extra => ({ ai: ai === undefined ? known?.ai ?? null : ai, monitor: monitor ?? known?.monitor ?? false, speed: speed ?? known?.speed ?? false });
    let next: Data;
    if (admin) {
      const [macs, people, billing, proxyPay] = await Promise.all([loadMacs(true), optional<Person[]>('/business/users'), optional<Billing>('/business/billing'), optional<ProxyOverview>('/business/proxy-pay').catch(() => undefined), ledger.refresh()]);
      next = { company, ...extra(), admin: { plans: Object.fromEntries(found), company, personal: personal.current, macs: macs!, people, billing, proxyPay: proxyPay as ProxyOverview | null } };
    } else next = { company, ...extra(), member: Object.fromEntries(found), macs: await loadMacs(false) };
    if (turn === latest.current) setData(known => {
      const now = { ...next, ...extra(known) };
      // Not answered just now: what was shown stays.
      if ('admin' in now && now.admin.proxyPay === undefined) now.admin = { ...now.admin, proxyPay: known && 'admin' in known ? known.admin.proxyPay : null };
      return now;
    });
  }, [ledger, request, optional, loadMacs]);

  const reload = useCallback(async () => {
    setBusy(true);
    setNotice(undefined);
    try { await refresh(); }
    catch (error) { setNotice({ text: errorText(error, t), bad: true }); }
    finally { setBusy(false); }
  }, [refresh, lang]);

  useEffect(() => {
    alive.current = true;
    void reload();
    return () => { alive.current = false; };
  }, [reload]);
  // Coming back to this tab shows what changed in the meantime.
  useEffect(() => {
    let last = Date.now();
    const back = () => {
      if (document.hidden || Date.now() - last < 30_000) return;
      last = Date.now();
      void refresh().catch(() => {});
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [refresh]);

  // Charges and shutdowns happen on their own while a Mac is on.
  const runs = (data && ('admin' in data ? data.admin.macs : 'member' in data ? data.macs : null))?.runs ?? [];
  const deploying = data && 'admin' in data && data.admin.plans['dedicated-vpn']?.gateway?.state === 'deploying';
  const wait = deploying ? 10_000 : runs.some(run => ['starting', 'pausing', 'resuming', 'stopping', 'aborting'].includes(run.state)) ? 15_000
    : runs.some(run => ['running', 'paused', 'scheduled'].includes(run.state)) ? 60_000 : 0;
  useEffect(() => {
    if (!wait) return;
    const timer = setInterval(() => { if (!document.hidden) void refresh().catch(() => {}); }, wait);
    return () => clearInterval(timer);
  }, [wait, refresh]);

  // Closing the page does not stop the clock, so the browser asks first. Links of the portal do not count.
  const running = runs.some(run => run.state === 'running');
  useEffect(() => {
    if (!running) return;
    let link = false;
    const click = (event: Event) => {
      link = Boolean((event.target as Element).closest?.('a[href]:not([target])'));
    };
    const leave = (event: BeforeUnloadEvent) => { if (!link) event.preventDefault(); };
    document.addEventListener('click', click);
    window.addEventListener('beforeunload', leave);
    return () => {
      document.removeEventListener('click', click);
      window.removeEventListener('beforeunload', leave);
    };
  }, [running]);

  const act: Tools['act'] = async (task, done, explain, background) => {
    if (busy) return false;
    if (!background) setBusy(true);
    setNotice(undefined);
    let text: string | undefined;
    let bad = false;
    try {
      await task();
      text = typeof done === 'function' ? done() : done;
    }
    catch (error) {
      bad = true;
      text = (error instanceof ApiError && explain?.(error)) || errorText(error, t);
    }
    // The outcome may be unclear after an error, so the page always shows the server's state.
    try { await refresh(); }
    catch (error) {
      text += ' ' + t('最新状态没有读到，请重新打开这个页面核对。', 'The latest state could not be loaded. Open this page again to check.');
    }
    setNotice(text ? { text, bad } : undefined);
    if (!background) setBusy(false);
    return !bad;
  };
  const consented: Tools['consented'] = send => withConsent(request, async () => await ask({
    title: t('先同意条款', 'Agree to the terms first'),
    body: t('同意后会继续这次购买。', 'Your purchase continues once you agree.'),
    agree: <ConsentText />,
    action: t('同意并继续', 'Agree and continue'),
  }) === true, send);
  const download: Tools['download'] = (path, name) => act(async () => saveFile(await fetchFile(api + path, token), name));
  const [stream] = useState<Stream>(() => streamer(api, token));
  const tools: Tools = { request, stream, download, act, refresh, ask, busy, go, requestIds: requestIds.current, consented };

  const asked = query.get('view') || (query.get('for') === 'ai-setup' ? 'ai-setup' : null);
  // What is closed is not in the menu, and its address leads to the first page.
  const has = (id: View) => (id === 'ai' || id === 'ai-seats' ? Boolean(data?.ai) : id === 'usage' ? Boolean(data?.monitor) : id === 'speed' ? Boolean(data?.speed)
    : id === 'proxy-pay' ? Boolean(data && 'admin' in data && data.admin.proxyPay && (data.admin.proxyPay.open || data.admin.proxyPay.subscriptions.length)) : true);
  const settings = asked === 'settings';
  const view: View = asked && Object.hasOwn(views, asked) && has(asked as View) ? asked as View : query.has('plan') ? 'vpn' : 'overview';
  const memberTitle = data && 'member' in data && data.macs ? t('我的服务', 'My services') : t('我的 VPN', 'My VPN');
  const memberViews: [View, string][] = [['overview', memberTitle], ...(['ai', 'usage', 'speed'] as const).filter(has).map((id): [View, string] => [id, id === 'ai' ? 'AI' : id === 'usage' ? t('我的用量', 'My usage') : views.speed[lang]])];
  const memberView = memberViews.some(([id]) => id === view) ? view : view === 'ai-seats' && has('ai') ? 'ai' : 'overview';
  const title = !data ? '' : settings ? t('设置', 'Settings') : 'admin' in data ? views[view][lang] : 'basic' in data ? t('我的账号', 'My account') : memberViews.find(([id]) => id === memberView)![1];
  useEffect(() => { if (title) document.title = title + ' — ' + t('企业门户', 'Business portal'); }, [title, lang]);
  useEffect(() => { setNotice(undefined); }, [view]);

  const status = (
    <div role="status" className={'mp-notice' + (notice?.bad ? ' mp-bad' : '')} hidden={!notice}>
      <span>{notice?.text}</span>
      <button type="button" className="mp-link" onClick={() => setNotice(undefined)}>{t('关闭', 'Close')}</button>
    </div>
  );
  const open = (id: string) => go({ view: id });
  if (!data) return (
    <Frame account={account} menu={[]} open={open}>
      {notice
        ? <section className="mp-card"><p role="alert">{notice.text}</p><button type="button" className="mp-button" disabled={busy} onClick={reload}>{t('重试', 'Try again')}</button></section>
        : <div role="status" className="mp-loading"><span className="mp-visually-hidden">{t('正在读取…', 'Loading…')}</span><i /><i /><i /></div>}
    </Frame>
  );
  const line = settings ? about.settings : 'admin' in data ? view === 'macs' && !data.admin.macs.available ? { zh: '按天或按小时租，或者在澳洲按月独用一台', en: 'Rent by the day or the hour, or have one to yourself in Australia by the month' } : about[view] : undefined;
  const heading = (
    <header className="mp-heading">
      <div><h1>{title}</h1>{line && <p>{line[lang]}</p>}</div>
    </header>
  );
  const last = { id: 'settings', name: t('设置', 'Settings') };
  const framed = (menu: MenuGroup[], current: string, body: ReactNode, balance?: ReactNode) => (
    <Frame account={account} menu={menu} current={settings ? 'settings' : current} company={data.company} balance={balance} open={open}>
      {heading}
      {settings ? <SettingsView account={account} billing={'admin' in data && Boolean(data.admin.billing)} tools={tools} /> : body}
      {status}
      {dialog}
    </Frame>
  );
  if ('basic' in data) return framed([{ items: [{ id: 'overview', name: t('我的账号', 'My account') }, last] }], 'overview', <BasicView {...data.basic} tools={tools} />);
  if ('member' in data) return framed([{ items: [...memberViews.map(([id, name]) => ({ id, name })), last] }], memberView,
    memberView === 'ai' ? <AiView ai={data.ai} tools={tools} />
      : memberView === 'usage' ? <UsageView own company={data.company} tools={tools} />
      : memberView === 'speed' ? <SpeedView tools={tools} />
      : <MemberView plans={data.member} macs={data.macs} tools={tools} />);
  const shown = (id: View) => has(id) && (id !== 'billing' || data.admin.billing) && (id !== 'staff' || !data.admin.personal);
  const menu = groups.map((group): MenuGroup => ({ name: group[lang], items: group.ids.flatMap(id => id === 'settings' ? [last] : shown(id as View) ? [{ id, name: views[id as View][lang] }] : []) })).filter(group => group.items.length);
  const Show = views[view].show;
  return framed(menu, view, <Show {...data.admin} ai={data.ai} monitor={data.monitor} speed={data.speed} api={api} ledger={ledger} query={query} tools={tools} />, <>
    <span className="mp-side-balance">{t('余额', 'Balance')} <b>{money(ledger.balanceCents)}</b></span>
    {ledger.heldCents > 0 && <small>{t(`另有 ${money(ledger.heldCents)} 冻结中`, `Another ${money(ledger.heldCents)} is held`)}</small>}
  </>);
}
