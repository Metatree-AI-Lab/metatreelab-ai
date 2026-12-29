import type { Person } from './api';
import { staffActions } from './actions';
import StaffDesk from './StaffDesk';
import { allPlans, applyText, contactHref, planName } from './text';
import type { Tools } from './types';
import { Card, useLang } from './ui';

/** Signed in while the services themselves are not switched on: the account works, and services are requested. */
export default function BasicView({ admin, people, tools }: { admin: boolean; people: Person[] | null; tools: Tools }) {
  const { lang, t } = useLang();
  if (!admin) return (
    <Card wide title={t('还没有分给你的服务', 'No services yet')}>
      <p>{t('账号已经能用。企业管理员开通服务并分给你以后，会显示在这里。', 'Your account works. Services appear here once your company administrator opens them and gives you access.')}</p>
    </Card>
  );
  const services = [...allPlans.map(id => ({ id, name: planName(id, lang) })), { id: 'remote-mac' as const, name: t('云端 Mac', 'Cloud Mac') }];
  return (
    <>
      <div className="mp-grid">
        <Card wide title={t('开通服务', 'Open a service')}>
          <p>{applyText(t)}</p>
          <ul className="mp-list">
            {services.map(({ id, name }) => (
              <li key={id}><span><b>{name}</b></span><a className="mp-link" href={contactHref(lang, id)}>{t('联系我们开通', 'Request it')} →</a></li>
            ))}
          </ul>
        </Card>
      </div>
      {people && <section className="mp-section"><h2>{t('员工', 'Employees')}</h2><StaffDesk plans={{}} people={people} tools={tools} actions={staffActions(tools, lang)} /></section>}
    </>
  );
}
