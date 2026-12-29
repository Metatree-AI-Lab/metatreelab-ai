import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { localizedHref } from '../../config/site';
import { Icon, isIcon } from './Icon';
import HomeScreenButton from './HomeScreen';
import { useLang } from './ui';

export type Account = { switchHref: string; signOut: () => void };
export type MenuGroup = { name?: string; items: { id: string; name: string }[] };
type Props = {
  account: Account; menu: MenuGroup[]; current?: string; company?: string;
  /** The balance and the way to add to it. Administrators only. */
  balance?: ReactNode; open: (id: string) => void; children: ReactNode;
};

/** What a phone shows at the bottom, most used first. The rest is behind the last button. */
const first = ['overview', 'vpn', 'topups', 'staff', 'spending'];

/** The page around everything after signing in: the menu on the left, or a bar at the bottom on small screens. */
export default function Frame({ account, menu, current, company, balance, open, children }: Props) {
  const { lang, t } = useLang();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const wide = matchMedia('(min-width: 1024px)');
    const close = () => setShown(false);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    document.body.style.overflow = 'hidden';
    addEventListener('keydown', escape);
    wide.addEventListener('change', close);
    return () => {
      document.body.style.overflow = '';
      removeEventListener('keydown', escape);
      wide.removeEventListener('change', close);
    };
  }, [shown]);
  const follow = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setShown(false);
    open(id);
  };
  const link = ({ id, name }: { id: string; name: string }) => (
    <a key={id} href={'?view=' + id} aria-current={id === current ? 'page' : undefined} onClick={event => follow(event, id)}>{isIcon(id) && <Icon name={id} />}<span>{name}</span></a>
  );
  const items = menu.flatMap(group => group.items);
  const all = items.length <= 5;
  const tabs = all ? items : first.flatMap(id => items.filter(item => item.id === id)).slice(0, 4);
  return (
    <div className="mp mp-frame">
      <aside className={'mp-side' + (shown ? ' mp-side-open' : '')}>
        <div className="mp-side-top">
          <a href={localizedHref('/', lang)} aria-label={t('返回 Metatree AI Lab 首页', 'Back to the Metatree AI Lab home page')}><img src="/logo.png" alt="Metatree AI Lab" width="300" height="97" /></a>
          <button type="button" className="mp-burger" onClick={() => setShown(false)}>{t('关闭', 'Close')}</button>
        </div>
        <div className="mp-side-body" id="mp-menu">
          {company && <div className="mp-side-company"><strong>{company}</strong>{balance}</div>}
          <nav className="mp-nav" aria-label={t('门户菜单', 'Portal menu')}>
            {menu.map((group, i) => (
              <div key={i} role="group" aria-label={group.name}>
                {group.name && <p>{group.name}</p>}
                {group.items.map(link)}
              </div>
            ))}
          </nav>
          <HomeScreenButton />
          <div className="mp-side-foot">
            <a href={account.switchHref} lang={lang === 'zh' ? 'en' : 'zh'}>{lang === 'zh' ? 'English' : '中文'}</a>
            <button type="button" onClick={account.signOut}>{t('退出登录', 'Sign out')}</button>
          </div>
        </div>
      </aside>
      <main className="mp-main-area">{children}</main>
      {items.length > 0 && <nav className="mp-tabbar" aria-label={t('常用页面', 'Main pages')}>
        {tabs.map(link)}
        {!all && <button type="button" aria-expanded={shown} aria-controls="mp-menu" data-on={shown || !tabs.some(item => item.id === current) || undefined} onClick={() => setShown(!shown)}><Icon name="more" /><span>{t('更多', 'More')}</span></button>}
      </nav>}
    </div>
  );
}
