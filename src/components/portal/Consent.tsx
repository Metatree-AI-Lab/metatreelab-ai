import { localizedHref } from '../../config/site';
import { useLang } from './ui';

/** The pages show the version that is sent to the server, see legal-version.mjs. */
export function ConsentText() {
  const { lang, t } = useLang();
  const link = (path: string, text: string) => <a className="mp-link" href={localizedHref(path, lang)} target="_blank" rel="noopener">{text}</a>;
  return <>{t('我同意', 'I agree to the ')}{link('/services/enterprise/terms/', t('服务条款', 'terms of service'))}{t('，并已阅读', ' and have read the ')}{link('/privacy/', t('隐私政策', 'privacy policy'))}{t('。', '.')}</>;
}

/** Must be ticked before registering or topping up. Never ticked to start with. */
export default function Consent({ name, checked, onChange, invalid, note }: { name: string; checked?: boolean; onChange?: (checked: boolean) => void; invalid?: boolean; note?: string }) {
  return (
    <label className="mp-check">
      <input type="checkbox" name={name} required checked={checked} onChange={onChange && (event => onChange(event.target.checked))} aria-invalid={invalid || undefined} />
      <span><ConsentText />{note && ' ' + note}</span>
    </label>
  );
}
