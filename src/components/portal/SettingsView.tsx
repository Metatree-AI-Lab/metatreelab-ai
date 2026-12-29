import { useEffect, useState } from 'react';
import type { Me } from './api';
import type { Account } from './Frame';
import type { Tools } from './types';
import HomeScreenButton from './HomeScreen';
import { Card, Facts, None, useLang } from './ui';

export default function SettingsView({ account, billing, tools }: { account: Account; billing: boolean; tools: Tools }) {
  const { lang, t } = useLang();
  const [me, setMe] = useState<Me | null>();
  const { request } = tools;
  useEffect(() => { request<Me>('/business/auth/me').then(setMe, () => setMe(null)); }, [request]);
  const show = (value?: string) => (me === undefined ? t('正在读取…', 'Loading…') : value || <None />);
  return (
    <div className="mp-grid">
      <Card title={t('我的账号', 'My account')}>
        <Facts rows={[
          [t('姓名', 'Name'), show(me?.name)],
          [t('登录邮箱', 'Sign-in email'), show(me?.email)],
          [t('公司', 'Company'), show(me?.business?.name)],
          [t('身份', 'Role'), show(me ? me.role === 'admin' ? t('管理员', 'Administrator') : t('员工', 'Employee') : undefined)],
        ]} />
        <p className="mp-small">{t('要改姓名、邮箱或公司名称，请写信到 ', 'To change your name, email or company name, write to ')}<a className="mp-link" href="mailto:hello@metatreelab.ai">hello@metatreelab.ai</a></p>
      </Card>
      <Card title={t('密码', 'Password')}>
        <p>{t('改好后，所有设备都要用新密码重新登录。', 'Afterwards, every device has to sign in again with the new password.')}</p>
        <button type="button" className="mp-button" onClick={() => tools.go({ view: 'password' })}>{t('修改密码', 'Change password')}</button>
      </Card>
      {billing && <Card title={t('开票资料', 'Billing details')}>
        <p>{t('公司名称、国家、ABN 和财务邮箱，用在收据和发票上。', 'The company name, country, ABN and finance email used on receipts and invoices.')}</p>
        <button type="button" className="mp-button" onClick={() => tools.go({ view: 'billing' })}>{t('去修改', 'Edit')}</button>
      </Card>}
      <HomeScreenButton card />
      <Card title={t('语言', 'Language')}>
        <p>{t('网页和之后收到的邮件会用你上次登录时选的语言。', 'Pages and later emails use the language you last signed in with.')}</p>
        <a className="mp-button" href={account.switchHref} lang={lang === 'zh' ? 'en' : 'zh'}>{lang === 'zh' ? 'Switch to English' : '切换到中文'}</a>
      </Card>
    </div>
  );
}
