import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { invitationRefused, origin, PASSWORD_MIN, passwordProblem, passwordRefused, type Refusal } from './account';
import { legalVersions } from './actions';
import { ApiError, client } from './api';
import Consent from './Consent';
import { errorText } from './errors';
import { Page } from './PasswordViews';
import { useLang } from './ui';

type Invitation = { valid: boolean; message?: string; businessName?: string; email?: string; contactName?: string };
export type SignedIn = { accessToken: string; expiresIn: number };
type Field = 'name' | 'password' | 'terms';

/** A company we invited sets up its first administrator. `done` gets the session the server opens. */
export default function InviteView({ api, token, done, signIn }: { api: string; token: string; done: (session: SignedIn) => void; signIn: () => void }) {
  const { lang, t } = useLang();
  const [invitation, setInvitation] = useState<Invitation>();
  const [refusal, setRefusal] = useState<Refusal | undefined>(() => token ? undefined : invitationRefused('邀请链接无效', t));
  const [failed, setFailed] = useState('');
  const [form, setForm] = useState({ name: '', password: '' });
  const [agreed, setAgreed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [problem, setProblem] = useState<{ field?: Field; text: string }>();
  const [busy, setBusy] = useState(false);
  const inputs = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setFailed('');
    try {
      const found = await client(api)<Invitation>('/business/register/invite/' + encodeURIComponent(token));
      if (!found.valid) return setRefusal(invitationRefused(found.message, t) ?? invitationRefused('邀请链接无效', t));
      setInvitation(found);
      setForm({ name: found.contactName ?? '', password: '' });
    } catch (error) { setFailed(errorText(error, t)); }
  }, [api, token, lang]);
  useEffect(() => { if (token) void load(); }, [load, token]);

  function refuse(next: { field?: Field; text: string }) {
    setProblem(next);
    if (next.field) inputs.current?.querySelector<HTMLElement>(`[name="${next.field}"]`)?.focus();
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!form.name.trim()) return refuse({ field: 'name', text: t('请填写你的姓名。', 'Enter your name.') });
    const wrong = passwordProblem({ password: form.password }, t);
    if (wrong) return refuse({ field: 'password', text: wrong.text });
    if (!agreed) return refuse({ field: 'terms', text: t('请先同意服务条款。', 'Please agree to the terms of service first.') });
    setBusy(true);
    setProblem(undefined);
    try {
      done(await client(api)<SignedIn>('/business/register/invite', 'POST', {
        // The server fails without a title, and it is not asked for here.
        token, name: form.name.trim(), title: t('管理员', 'Administrator'), password: form.password, ...origin(lang), ...legalVersions,
      }));
    } catch (error) {
      const known = error instanceof ApiError ? invitationRefused(error.code, t) : undefined;
      const weak = error instanceof ApiError ? passwordRefused(error.code, t) : undefined;
      if (known) setRefusal(known);
      else refuse(weak ? { field: 'password', text: weak.text } : { text: errorText(error, t) });
      setBusy(false);
    }
  }
  const toSignIn = <button type="button" className="mp-link" onClick={signIn}>{t('去登录', 'Go to sign in')} →</button>;
  if (refusal) return (
    <Page title={refusal.signIn ? t('账号已经建好', 'The account exists already') : t('这个邀请不能用了', 'This invitation cannot be used')}>
      <p role="alert">{refusal.text}{refusal.contact && <> <a className="mp-link" href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a></>}</p>
      {toSignIn}
    </Page>
  );
  if (!invitation) return (
    <main className="mp-login">
      {failed ? <section className="mp-card"><p role="alert">{failed}</p><button type="button" className="mp-button" onClick={() => void load()}>{t('重试', 'Try again')}</button></section>
        : <p role="status">{t('正在读取…', 'Loading…')}</p>}
    </main>
  );
  const field = (name: 'name' | 'password') => ({
    name, required: true, value: form[name], 'aria-invalid': problem?.field === name || undefined, 'aria-describedby': problem?.field === name ? 'mp-problem' : undefined,
    onChange: (event: { target: { value: string } }) => { setForm({ ...form, [name]: event.target.value }); setProblem(undefined); },
  });
  return (
    <Page title={t(`加入 ${invitation.businessName}`, `Join ${invitation.businessName}`)} onSubmit={submit}>
      <div ref={inputs} className="mp-fields">
        <p>{t('设置姓名和密码后，你就是企业管理员，可以充值、开通服务和添加员工。', 'Set your name and password. You will be the administrator, who can top up, open services and add employees.')}</p>
        <label>{t('登录邮箱', 'Sign-in email')}<input type="email" value={invitation.email ?? ''} autoComplete="username" readOnly /></label>
        <label>{t('你的姓名', 'Your name')}<input {...field('name')} autoComplete="name" /></label>
        <label>{t(`密码（至少 ${PASSWORD_MIN} 位）`, `Password (at least ${PASSWORD_MIN} characters)`)}<input type={visible ? 'text' : 'password'} {...field('password')} autoComplete="new-password" /></label>
        <label className="mp-check"><input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} /><span>{t('显示密码', 'Show password')}</span></label>
        <Consent name="terms" checked={agreed} invalid={problem?.field === 'terms'} onChange={next => { setAgreed(next); setProblem(undefined); }} />
      </div>
      <p role="alert" id="mp-problem" className="mp-error">{problem?.text}</p>
      <button className="mp-button mp-main" disabled={busy}>{busy ? t('正在建立账号…', 'Creating…') : t('接受邀请', 'Accept invitation')}</button>
      {toSignIn}
    </Page>
  );
}
