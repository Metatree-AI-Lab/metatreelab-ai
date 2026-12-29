import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { emailProblem, origin, PASSWORD_MIN, passwordProblem, passwordRefused, type NewPassword, type PasswordProblem } from './account';
import { ApiError, client } from './api';
import { errorText } from './errors';
import { useLang } from './ui';

export function Page({ title, children, onSubmit }: { title: string; children: ReactNode; onSubmit?: (event: SubmitEvent<HTMLFormElement>) => void }) {
  return (
    <main className="mp-login">
      {onSubmit ? <form className="mp-card" onSubmit={onSubmit} noValidate><h1>{title}</h1>{children}</form>
        : <section className="mp-card"><h1>{title}</h1>{children}</section>}
    </main>
  );
}

const RESEND_WAIT = 60;
/** Also sends a new link to an employee who never set a password. */
export function ForgotView({ api, signIn }: { api: string; signIn: () => void }) {
  const { lang, t } = useLang();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(0);
  const [wait, setWait] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const back = <button type="button" className="mp-link" onClick={signIn}>{t('返回登录', 'Back to sign in')} →</button>;
  async function send() {
    setBusy(true);
    setError('');
    try {
      await client(api)('/business/auth/forgot-password', 'POST', { email: email.trim(), ...origin(lang) });
      setSent(sent + 1);
      setWait(RESEND_WAIT);
    } catch (problem) { setError(errorText(problem, t)); }
    setBusy(false);
  }
  function submit(event: SubmitEvent) {
    event.preventDefault();
    const wrong = emailProblem(email, t);
    if (wrong) { setError(wrong.text); input.current?.focus(); return; }
    void send();
  }
  // The server answers the same for an unknown address, so nobody can find out who has an account.
  if (sent) return (
    <Page title={t('去邮箱看看', 'Check your email')}>
      <p role="status">{sent > 1 && t('又发了一封，请用最新的那封。', 'Sent again. Please use the latest email. ')}{t(`如果 ${email.trim()} 注册过，会收到一封设置密码的邮件，链接 24 小时内有效，只能用一次。没收到的话，看看垃圾邮件。`, `If ${email.trim()} has an account, a link to set a password is on its way. It works once, within 24 hours. If it is not there, check your spam folder.`)}</p>
      {error && <p role="alert" className="mp-error">{error}</p>}
      <button type="button" className="mp-button" disabled={busy || wait > 0} onClick={() => void send()}>
        {busy ? t('正在发送…', 'Sending…') : wait ? t(`${wait} 秒后可重新发送`, `Send again in ${wait} s`) : t('重新发送', 'Send again')}
      </button>
      {back}
    </Page>
  );
  return (
    <Page title={t('设置或重置密码', 'Set or reset your password')} onSubmit={submit}>
      <p>{t('填写登录用的邮箱，我们把设置密码的链接发给你。', 'Enter the email address you sign in with, and we will send you a link to set a password.')}</p>
      <label>{t('企业邮箱', 'Business email')}<input ref={input} type="email" name="email" autoComplete="username" required value={email}
        aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'mp-problem' : undefined}
        onChange={event => { setEmail(event.target.value); setError(''); }} /></label>
      <p role="alert" id="mp-problem" className="mp-error">{error}</p>
      <button className="mp-button mp-main" disabled={busy}>{busy ? t('正在发送…', 'Sending…') : t('发送链接', 'Send link')}</button>
      {back}
    </Page>
  );
}

type PasswordFormProps = {
  title: string;
  text: string;
  /** Asks for the current password too, and calls it by this name. */
  current?: string;
  send: (form: NewPassword) => Promise<unknown>;
  done: () => void;
  children?: ReactNode;
};
function PasswordForm({ title, text, current, send, done, children }: PasswordFormProps) {
  const { t } = useLang();
  const [form, setForm] = useState<NewPassword>(current ? { current: '', password: '' } : { password: '' });
  const [problem, setProblem] = useState<PasswordProblem>();
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const inputs = useRef<Partial<Record<keyof NewPassword, HTMLInputElement | null>>>({});
  function refuse(next: PasswordProblem) {
    setProblem(next);
    if (next.field) inputs.current[next.field]?.focus();
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const wrong = passwordProblem(form, t);
    if (wrong) return refuse(wrong);
    setBusy(true);
    setProblem(undefined);
    try { await send(form); }
    catch (error) {
      refuse((error instanceof ApiError && passwordRefused(error.code, t)) || { text: errorText(error, t) });
      setBusy(false);
      return;
    }
    done();
  }
  const field = (name: keyof NewPassword, label: string, autoComplete: string) => (
    <label>{label}<input ref={input => { inputs.current[name] = input; }} name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required value={form[name]}
      aria-invalid={problem?.field === name || undefined} aria-describedby={problem?.field === name ? 'mp-problem' : undefined}
      onChange={event => { setForm({ ...form, [name]: event.target.value }); setProblem(undefined); }} /></label>
  );
  return (
    <Page title={title} onSubmit={submit}>
      <p>{text}</p>
      {current && field('current', current, 'current-password')}
      {field('password', t(`新密码（至少 ${PASSWORD_MIN} 位）`, `New password (at least ${PASSWORD_MIN} characters)`), 'new-password')}
      <label className="mp-check"><input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} /><span>{t('显示密码', 'Show password')}</span></label>
      <p role="alert" id="mp-problem" className="mp-error">{problem?.text}</p>
      <button className="mp-button mp-main" disabled={busy}>{busy ? t('正在保存…', 'Saving…') : t('保存新密码', 'Save new password')}</button>
      {children}
    </Page>
  );
}

/** Opened from the link in the email: a new employee sets a password here, and anyone resets a forgotten one. */
export function SetView({ api, token, done, forgot }: { api: string; token: string; done: () => void; forgot: () => void }) {
  const { t } = useLang();
  const again = <button type="button" className="mp-link" onClick={forgot}>{t('重新发送链接', 'Send a new link')} →</button>;
  if (!token) return (
    <Page title={t('链接不完整', 'This link is not complete')}>
      <p>{t('请从邮件里重新点开，或者重新发送一个链接。', 'Open it from the email again, or have a new one sent.')}</p>
      {again}
    </Page>
  );
  return (
    <PasswordForm title={t('设置密码', 'Set your password')} text={t('保存后用这个密码登录。', 'Once it is saved, sign in with this password.')}
      send={({ password }) => client(api)('/business/auth/reset-password', 'POST', { token, newPassword: password })} done={done}>
      <p className="mp-small">{t('公司能看到你用了多少：AI 积分、云端 Mac 时长、有没有 VPN 席位。看不到你访问的网址、和 AI 的对话、文件和画面。登录后可以在门户里看到同一份数据。', 'Your company can see how much you use: AI credits, cloud Mac time and whether you have a VPN seat. It cannot see the addresses you visit, your AI conversations, your files or your screen. Once signed in you can see the same information in the portal.')}</p>
      {again}
    </PasswordForm>
  );
}

/** Changing the password ends every session, so `done` leads to the sign-in page. */
export function ChangeView({ api, token, done, expired, cancel }: { api: string; token: string; done: () => void; expired: () => void; cancel: () => void }) {
  const { t } = useLang();
  return (
    <PasswordForm title={t('修改密码', 'Change password')} text={t('改好后要用新密码重新登录。', 'You will need to sign in again with the new password.')} current={t('现在的密码', 'Current password')}
      send={async ({ current, password }) => {
        try { await client(api, token)('/business/auth/password', 'PUT', { currentPassword: current, newPassword: password }); }
        catch (error) {
          if (error instanceof ApiError && error.status === 401) expired();
          throw error;
        }
      }}
      done={done}>
      <button type="button" className="mp-link" onClick={cancel}>{t('取消', 'Cancel')}</button>
    </PasswordForm>
  );
}
