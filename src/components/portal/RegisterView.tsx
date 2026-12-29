import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { legalVersions } from './actions';
import { ApiError, client, notOpen } from './api';
import { CODE_LENGTH, codeProblem, emailProblem, origin, PASSWORD_MIN, registrationBody, registrationProblem, registrationRefused, sizes, type Problem, type Registration } from './account';
import { CodeInput, Field, FormNote, Other, PasswordInput, Steps } from './AuthShell';
import Consent from './Consent';
import { errorText } from './errors';
import { contactHref } from './text';
import { useLang } from './ui';

const WAIT = 60;
type Trouble = { field?: Problem['field'] | 'terms'; text: string };

/** A new company with its first administrator, or one person: first the email address and its code, then the rest.
 * The server says whether it needs the code, and checks it together with everything else, so a wrong one leads back to the first step.
 * `done` signs in with what was entered. */
export default function RegisterView({ api, personal, done, signIn }: { api: string; personal: boolean; done: (email: string, password: string) => Promise<void>; signIn: () => void }) {
  const { lang, t } = useLang();
  const [form, setForm] = useState<Registration>({ personal, company: '', size: sizes[0], name: '', title: '', phone: '', email: '', code: '', password: '' });
  const [problem, setProblem] = useState<Trouble>();
  const [busy, setBusy] = useState<'code' | 'register'>();
  const [sent, setSent] = useState('');
  const [wait, setWait] = useState(0);
  const [step, setStep] = useState<1 | 2>(1);
  const [needsCode, setNeedsCode] = useState(true);
  const [closed, setClosed] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // After the step has changed, so the field is there.
  useEffect(() => {
    if (problem?.field) box.current?.querySelector<HTMLElement>(`[name="${problem.field}"]`)?.focus();
  }, [problem]);
  useEffect(() => { if (step === 2) box.current?.querySelector<HTMLElement>('[name="kind"]:checked')?.focus(); }, [step]);
  useEffect(() => { if (sent) box.current?.querySelector<HTMLElement>('[name="code"]')?.focus(); }, [sent]);

  function refuse(next: Trouble) {
    if (next.field === 'email') setSent('');
    if (next.field === 'email' || next.field === 'code') setStep(1);
    setProblem(next);
  }
  const explain = (error: unknown) =>
    notOpen(error) ? setClosed(true) : refuse((error instanceof ApiError && registrationRefused(error.code, t)) || { text: errorText(error, t) });

  async function sendCode() {
    const wrong = emailProblem(form.email, t);
    if (wrong) return refuse(wrong);
    const email = form.email.trim();
    setBusy('code');
    setProblem(undefined);
    try {
      const { codeRequired } = await client(api)<{ codeRequired?: boolean }>('/business/auth/send-verification-code', 'POST', { email, ...origin(lang) });
      setForm(known => ({ ...known, code: '' }));
      // The server decides, so both ways work with the same page.
      setNeedsCode(codeRequired !== false);
      if (codeRequired === false) { setBusy(undefined); return setStep(2); }
      setSent(email);
      setWait(WAIT);
    } catch (error) { explain(error); }
    setBusy(undefined);
  }
  function next(code = form.code) {
    const wrong = codeProblem(code, t);
    if (wrong) return refuse(wrong);
    setProblem(undefined);
    setStep(2);
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    if (step === 1) return sent ? next() : sendCode();
    const wrong = registrationProblem(form, t, needsCode);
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
    onChange: (event: { target: { value: string } }) => { setForm({ ...form, [name]: event.target.value }); setProblem(undefined); },
  });
  const error = (name: Trouble['field']) => (problem?.field === name ? problem?.text : undefined);
  const optional = t('（选填）', ' (optional)');
  const toSignIn = <Other text={t('已经有账号？', 'Already have an account?')} action={t('去登录', 'Sign in')} onClick={signIn} />;
  if (closed) return (
    <main className="mp-login">
      <section className="mp-card">
        <header className="mp-auth-head">
          <h1>{t('我们来帮你开通', 'We will set it up for you')}</h1>
          <p role="status">{t('现在还不能自己注册。把公司名称和想用的服务告诉我们，我们开好账号后联系你。', 'You cannot register by yourself yet. Tell us your company name and what you need. We will create the account and get in touch.')}</p>
        </header>
        <a className="mp-button mp-main" href={contactHref(lang)}>{t('联系我们开通', 'Contact us')}</a>
        <p className="mp-small">{t('也可以直接发邮件到 ', 'Or email ')}<a className="mp-link" href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a></p>
        {toSignIn}
      </section>
    </main>
  );
  return (
    <main className="mp-login">
      <form ref={box} className="mp-card" onSubmit={submit} noValidate>
        <h1>{t('注册账号', 'Create an account')}</h1>
        <Steps names={[t('邮箱', 'Your email'), form.personal ? t('姓名和密码', 'Name and password') : t('公司和密码', 'Company and password')]} current={step} />
        {step === 1 ? <>
          {!sent ? <>
            <Field label={t('工作邮箱', 'Work email')} error={error('email')}>{props => <input {...props} type="email" {...field('email')} autoComplete="username" placeholder="name@company.com" required />}</Field>
            <p className="mp-small">{t('以后用这个邮箱登录，忘记密码也靠它找回，请填能收信的邮箱。', 'You will sign in with this address and use it to reset your password, so enter one that receives email.')}</p>
          </> : <>
            <p role="status" className="mp-sentence">{t('验证码已发到 ', 'We sent a code to ')}<strong>{sent}</strong>{t('，15 分钟内有效。', '. It works for 15 minutes.')} <button type="button" className="mp-link" onClick={() => { setSent(''); setProblem(undefined); }}>{t('换邮箱', 'Change')}</button></p>
            <Field label={t('邮箱验证码', 'Email code')} error={error('code')}
              aside={<button type="button" className="mp-link" disabled={Boolean(busy) || wait > 0} onClick={() => void sendCode()}>
                {busy === 'code' ? t('正在发送…', 'Sending…') : wait ? t(`${wait} 秒后可重发`, `Resend in ${wait} s`) : t('重新发送', 'Send again')}
              </button>}>
              {props => <CodeInput {...props} length={CODE_LENGTH} value={form.code} onChange={code => {
                setForm({ ...form, code });
                setProblem(undefined);
                if (code.length === CODE_LENGTH && !problem) next(code);
              }} />}
            </Field>
            <p className="mp-small">{t('没收到的话，看看垃圾邮件。', 'If it is not there, check your spam folder.')}</p>
          </>}
        </> : <>
          <p className="mp-sentence"><strong>{form.email.trim()}</strong> <button type="button" className="mp-link" onClick={() => { setSent(''); setStep(1); setProblem(undefined); }}>{t('换邮箱', 'Change')}</button></p>
          <fieldset className="mp-choice">
            <legend>{t('谁来用', 'Who is it for?')}</legend>
            <div className="mp-options">
              {[false, true].map(personal => (
                <label key={String(personal)} className="mp-option">
                  <input type="radio" name="kind" checked={form.personal === personal} onChange={() => { setForm({ ...form, personal }); setProblem(undefined); }} />
                  <span>{personal ? t('我自己', 'Just me') : t('公司', 'A company')}<small>{personal ? t('一个人用', 'For one person') : t('可以添加员工', 'You can add employees')}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
          {!form.personal && <div className="mp-pair">
            <Field label={t('公司名称', 'Company name')} error={error('company')}>{props => <input {...props} {...field('company')} autoComplete="organization" placeholder={t('公司全称', 'Registered name')} required />}</Field>
            <Field label={t('公司人数', 'Company size')}>{props => <select {...props} {...field('size')}>{sizes.map(size => <option key={size} value={size}>{size.replace('-', '–')}</option>)}</select>}</Field>
          </div>}
          <div className={form.personal ? undefined : 'mp-pair'}>
            <Field label={t('你的姓名', 'Your name')} error={error('name')}>{props => <input {...props} {...field('name')} autoComplete="name" placeholder={t('怎么称呼你', 'Full name')} required />}</Field>
            {!form.personal && <Field label={t('电话', 'Phone') + optional}>{props => <input {...props} type="tel" {...field('phone')} autoComplete="tel" placeholder="+61" />}</Field>}
          </div>
          <Field label={t('密码', 'Password')} error={error('password')}>{props => <PasswordInput {...props} {...field('password')} autoComplete="new-password" placeholder={t(`至少 ${PASSWORD_MIN} 位`, `At least ${PASSWORD_MIN} characters`)} required />}</Field>
          <Consent name="terms" checked={agreed} invalid={problem?.field === 'terms'} onChange={now => { setAgreed(now); setProblem(undefined); }} />
        </>}
        <FormNote>{problem && (!problem.field || problem.field === 'terms') && problem.text}</FormNote>
        <button className="mp-button mp-main" disabled={Boolean(busy)}>
          {step === 1 ? sent ? t('下一步', 'Continue') : busy === 'code' ? t('请稍候…', 'Please wait…') : t('下一步', 'Continue')
            : busy === 'register' ? t('正在注册…', 'Creating…') : t('完成注册', 'Create account')}
        </button>
        {step === 1 && toSignIn}
      </form>
    </main>
  );
}
