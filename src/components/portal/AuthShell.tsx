import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { localizedHref } from '../../config/site';
import VpnMap from '../enterprise/VpnMap';
import { useLang } from './ui';
import './portal.css';
import './auth.css';

/** Sign-in, registration and password pages: the video and what the portal is for, next to the form. */
export function AuthShell({ switchHref, action, children }: { switchHref: string; action?: ReactNode; children: ReactNode }) {
  const { lang, t } = useLang();
  const to = (path: string) => localizedHref(path, lang);
  return (
    <div className="mp mp-auth">
      <header className="mp-glass">
        <a className="mp-glass-logo" href={to('/')} aria-label={t('返回 Metatree AI Lab 首页', 'Back to the Metatree AI Lab home page')}>
          <img src="/logo.png" alt="Metatree AI Lab" width="300" height="97" />
        </a>
        <nav aria-label={t('网站菜单', 'Site menu')}>
          <a className="mp-glass-wide" href={to('/services/enterprise/')}>{t('企业服务', 'Business services')}</a>
          <a className="mp-glass-wide" href={to('/contact/')}>{t('联系我们', 'Contact')}</a>
          <a href={switchHref} lang={lang === 'zh' ? 'en' : 'zh'}>{lang === 'zh' ? 'EN' : '中文'}</a>
          {action}
        </nav>
      </header>
      <div className="mp-auth-body">
        <aside className="mp-auth-brand">
          <div className="mp-auth-view"><VpnMap /></div>
          <div className="mp-auth-words">
            <p className="mp-auth-title">{lang === 'zh' ? <><span>一个账号，</span><span>管好整家公司。</span></> : <><span>One account</span> <span>for your whole team.</span></>}</p>
            <p className="mp-auth-text">{t('企业 VPN、AI 会员、云端 Mac、员工和账单，都在这里申请和管理。', 'Request and manage business VPN, AI membership, Cloud Mac, employees and billing in one place.')}</p>
          </div>
        </aside>
        <div className="mp-auth-side">
          {children}
          <footer className="mp-auth-foot">
            <a href={to('/services/enterprise/terms/')}>{t('服务条款', 'Terms')}</a>
            <a href={to('/privacy/')}>{t('隐私政策', 'Privacy')}</a>
            <a href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a>
          </footer>
        </div>
      </div>
    </div>
  );
}

type FieldProps = { label: string; /** Beside the label, such as a link. */ aside?: ReactNode; error?: string; children: (props: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode };
/** A labelled control with its own error below it. */
export function Field({ label, aside, error, children }: FieldProps) {
  const id = useId();
  return (
    <div className="mp-field">
      <div className="mp-field-top"><label htmlFor={id}>{label}</label>{aside}</div>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? id + '-error' : undefined })}
      {error && <p role="alert" id={id + '-error'} className="mp-error mp-field-error">{error}</p>}
    </div>
  );
}

export function PasswordInput({ ref, ...props }: InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);
  return (
    <div className="mp-secret">
      <input {...props} ref={ref} type={visible ? 'text' : 'password'} />
      <button type="button" aria-pressed={visible} aria-label={t('显示密码', 'Show password')} onClick={() => setVisible(!visible)}>{visible ? t('隐藏', 'Hide') : t('显示', 'Show')}</button>
    </div>
  );
}

/** What went wrong with the whole form, or good news from the page before. */
export function FormNote({ good, children }: { good?: boolean; children: ReactNode }) {
  return children ? <p role="alert" className={'mp-form-note' + (good ? ' mp-form-good' : '')}>{children}</p> : null;
}

/** The way to the other page, below the main button. */
export function Other({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <div className="mp-other">
      <span>{text}</span>
      <button type="button" className="mp-button" onClick={onClick}>{action}</button>
    </div>
  );
}

export function Steps({ names, current }: { names: string[]; current: number }) {
  return <ol className="mp-progress">{names.map((name, i) => <li key={name} aria-current={i + 1 === current ? 'step' : undefined} data-done={i + 1 <= current || undefined}><b>{i + 1}</b>{name}</li>)}</ol>;
}

/** One input over a row of boxes, so pasting and the code suggested by a phone both work. */
export function CodeInput({ length, value, onChange, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { length: number; value: string; onChange: (code: string) => void }) {
  const [focused, setFocused] = useState(false);
  const at = Math.min(value.length, length - 1);
  return (
    <div className="mp-digits" data-invalid={props['aria-invalid']}>
      <input {...props} name="code" inputMode="numeric" autoComplete="one-time-code" required value={value}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onSelect={event => { const end = event.currentTarget.value.length; if (event.currentTarget.selectionStart !== end) event.currentTarget.setSelectionRange(end, end); }}
        onChange={event => onChange(event.target.value.replace(/\D/g, '').slice(0, length))} />
      {Array.from({ length }, (_, i) => <span key={i} aria-hidden="true" data-active={(focused && i === at) || undefined}>{value[i]}</span>)}
    </div>
  );
}
