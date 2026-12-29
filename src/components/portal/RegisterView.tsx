import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { legalVersions } from './actions';
import { ApiError, client, notOpen } from './api';
import { CODE_LENGTH, emailProblem, origin, PASSWORD_MIN, registrationBody, registrationProblem, registrationRefused, sizes, type Problem, type Registration } from './account';
import Consent from './Consent';
import { errorText } from './errors';
import { contactHref } from './text';
import { useLang } from './ui';

const WAIT = 60;
type Trouble = { field?: Problem['field'] | 'terms'; text: string; contact?: boolean };

/** A new company with its first administrator, or one person. `done` signs in with what was entered. */
export default function RegisterView({ api, done, signIn }: { api: string; done: (email: string, password: string) => Promise<void>; signIn: () => void }) {
  const { lang, t } = useLang();
  const [form, setForm] = useState<Registration>({ personal: false, company: '', size: sizes[0], name: '', title: '', phone: '', email: '', code: '', password: '' });
  const [problem, setProblem] = useState<Trouble>();
  const [busy, setBusy] = useState<'code' | 'register'>();
  const [sent, setSent] = useState('');
  const [wait, setWait] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [visible, setVisible] = useState(false);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function refuse(next: Trouble) {
    setProblem(next);
    if (next.field) box.current?.querySelector<HTMLElement>(`[name="${next.field}"]`)?.focus();
  }
  const explain = (error: unknown) =>
    refuse(notOpen(error) ? { text: t('请联系我们，我们帮你开通账号。', 'Please contact us and we will set up your account.'), contact: true } : (error instanceof ApiError && registrationRefused(error.code, t)) || { text: errorText(error, t) });

  async function sendCode() {
    const wrong = emailProblem(form.email, t);
    if (wrong) return refuse(wrong);
    const email = form.email.trim();
    setBusy('code');
    setProblem(undefined);
    try {
      await client(api)('/business/auth/send-verification-code', 'POST', { email, ...origin(lang) });
      setSent(email);
      setWait(WAIT);
      box.current?.querySelector<HTMLElement>('[name="code"]')?.focus();
    } catch (error) { explain(error); }
    setBusy(undefined);
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const wrong = registrationProblem(form, t);
    if (wrong) return refuse(wrong);
    if (!agreed) return refuse({ field: 'terms', text: t('请先同意服务条款。', 'Please agree to the terms of service first.') });
    setBusy('register');
    setProblem(undefined);
    try {
      await client(api)('/business/register', 'POST', { ...registrationBody(form, t), ...origin(lang), ...legalVersions });
    } catch (error) {
      explain(error);
      setBusy(undefined);
      return;
    }
    await done(form.email.trim(), form.password);
  }
  const field = (name: Exclude<keyof Registration, 'personal'>) => ({
    name,
    value: form[name],
    'aria-invalid': problem?.field === name || undefined,
    'aria-describedby': problem?.field === name ? 'mp-problem' : undefined,
    onChange: (event: { target: { value: string } }) => { setForm({ ...form, [name]: event.target.value }); setProblem(undefined); },
  });
  const waiting = wait > 0 && sent === form.email.trim();
  const optional = t('（选填）', ' (optional)');
  return (
    <main className="mp-login">
      <form ref={box} className="mp-card" onSubmit={submit} noValidate>
        <h1>{t('注册账号', 'Create an account')}</h1>
        <fieldset className="mp-choice">
          <legend>{t('谁来用', 'Who is it for?')}</legend>
          <div className="mp-options">
            {[false, true].map(personal => (
              <label key={String(personal)} className="mp-option">
                <input type="radio" name="kind" checked={form.personal === personal} onChange={() => { setForm({ ...form, personal }); setProblem(undefined); }} />
                <span>{personal ? t('我自己', 'Just me') : t('公司', 'A company')}<small>{personal ? t('一个人用 VPN 或云端 Mac', 'VPN or Cloud Mac for one person') : t('你是管理员，可以添加员工', 'You are the administrator and can add employees')}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        {!form.personal && <><label>{t('公司名称', 'Company name')}<input {...field('company')} autoComplete="organization" required /></label>
        <label>{t('公司人数', 'Company size')}<select {...field('size')}>{sizes.map(size => <option key={size} value={size}>{size.replace('-', '–')}</option>)}</select></label></>}
        <label>{t('你的姓名', 'Your name')}<input {...field('name')} autoComplete="name" required /></label>
        {!form.personal && <><label>{t('职位', 'Job title') + optional}<input {...field('title')} autoComplete="organization-title" /></label>
        <label>{t('电话', 'Phone') + optional}<input type="tel" {...field('phone')} autoComplete="tel" /></label></>}
        <label>{form.personal ? t('邮箱', 'Email') : t('企业邮箱', 'Business email')}<input type="email" {...field('email')} autoComplete="username" required /></label>
        <div className="mp-code">
          <label>{t('邮箱验证码', 'Email code')}
            <input {...field('code')} inputMode="numeric" autoComplete="one-time-code" maxLength={CODE_LENGTH} required
              onChange={event => { setForm({ ...form, code: event.target.value.replace(/\D/g, '') }); setProblem(undefined); }} />
          </label>
          <button type="button" className="mp-button" disabled={Boolean(busy) || waiting} onClick={sendCode}>
            {busy === 'code' ? t('正在发送…', 'Sending…') : waiting ? t(`${wait} 秒后可重发`, `Resend in ${wait} s`) : t('获取验证码', 'Get code')}
          </button>
        </div>
        <p role="status" className="mp-small mp-sent">{sent === form.email.trim() && sent && t(`验证码已发到 ${sent}，15 分钟内有效。没收到的话，看看垃圾邮件。`, `A code was sent to ${sent}. It works for 15 minutes. If it is not there, check your spam folder.`)}</p>
        <label>{t(`密码（至少 ${PASSWORD_MIN} 位）`, `Password (at least ${PASSWORD_MIN} characters)`)}<input type={visible ? 'text' : 'password'} {...field('password')} autoComplete="new-password" required /></label>
        <label className="mp-check"><input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} /><span>{t('显示密码', 'Show password')}</span></label>
        <Consent name="terms" checked={agreed} invalid={problem?.field === 'terms'} onChange={next => { setAgreed(next); setProblem(undefined); }} />
        <p role="alert" id="mp-problem" className="mp-error">{problem?.text}{problem?.contact && <> <a className="mp-link" href={contactHref(lang)}>{t('联系我们开通', 'Contact us')} →</a></>}</p>
        <button className="mp-button mp-main" disabled={Boolean(busy)}>{busy === 'register' ? t('正在注册…', 'Creating…') : t('注册', 'Create account')}</button>
        <button type="button" className="mp-link" onClick={signIn}>{t('已有账号？去登录', 'Already have an account? Sign in')} →</button>
      </form>
    </main>
  );
}
