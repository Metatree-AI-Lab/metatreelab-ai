import { useEffect, useRef, useState, type ReactNode } from 'react';
import { homeScreenWay, type HomeScreenWay } from './home-screen';
import { Card, useLang } from './ui';

type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
declare global {
  interface Window { /** Set in PortalLayout.astro. */ homeScreenPrompt?: InstallPrompt }
}
const find = (): HomeScreenWay => homeScreenWay({
  agent: navigator.userAgent, touches: navigator.maxTouchPoints, offered: Boolean(window.homeScreenPrompt),
  standalone: matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
});

const pictures = {
  share: 'M12 15V4M8.500 7.200L12 3.700l3.500 3.500M8 10H6v10h12V10h-2',
  add: 'M5 5h14v14H5zM12 9v6M9 12h6',
  done: 'M5 12.500l4.500 4.500L19 7.500',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  browser: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z',
};

/** Puts the portal on the phone's home screen, or shows how. Nothing on a computer, or once it is there. */
export default function HomeScreenButton({ card = false }: { card?: boolean }) {
  const { t } = useLang();
  const [way, setWay] = useState(find);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const look = () => setWay(find());
    const installed = () => { window.homeScreenPrompt = undefined; setWay(null); };
    addEventListener('homescreen', look);
    addEventListener('appinstalled', installed);
    // Android only: tells whether it was installed earlier.
    const { getInstalledRelatedApps } = navigator as { getInstalledRelatedApps?: () => Promise<unknown[]> };
    getInstalledRelatedApps?.call(navigator).then(apps => { if (apps.length) setWay(null); }, () => {});
    look();
    return () => {
      removeEventListener('homescreen', look);
      removeEventListener('appinstalled', installed);
    };
  }, []);
  useEffect(() => { if (shown) dialog.current?.showModal(); }, [shown]);
  if (!way) return null;

  async function start() {
    const prompt = window.homeScreenPrompt;
    if (way !== 'ask' || !prompt) return setShown(true);
    // The browser accepts it once. After a no, the steps by hand remain.
    window.homeScreenPrompt = undefined;
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      setWay(outcome === 'accepted' ? null : find());
    } catch { setWay(find()); }
  }
  const add: [keyof typeof pictures, ReactNode] = ['add', t('往下找，点「添加到主屏幕」。', 'Scroll down and tap “Add to Home Screen”.')];
  const steps: [keyof typeof pictures, ReactNode][] = way === 'in-app' ? [
    ['more', t('点右上角的「…」。', 'Tap “…” at the top right.')],
    ['browser', t('选「在浏览器打开」或「在 Safari 中打开」。', 'Choose to open the page in your browser or in Safari.')],
    ['add', t('登录后，再点一次「加到手机桌面」。', 'Sign in there and tap “Add to home screen” again.')],
  ] : way === 'android' || way === 'ask' ? [
    ['more', t('点浏览器的菜单，一般在右上角。', 'Open the browser menu, usually at the top right.')],
    ['add', t('点「添加到主屏幕」或「安装应用」。', 'Tap “Add to Home screen” or “Install app”.')],
    ['done', t('点「添加」或「安装」。', 'Tap “Add” or “Install”.')],
  ] : [
    ['share', way === 'ios'
      ? t('点 Safari 的分享按钮，方框加向上箭头。看不到就先点「…」。', 'Tap Share in Safari, the box with an arrow pointing up. If you cannot see it, tap “…” first.')
      : t('点地址栏旁边的分享按钮，方框加向上箭头。', 'Tap Share next to the address bar, the box with an arrow pointing up.')],
    add,
    ['done', t('点右上角的「添加」。', 'Tap “Add” at the top right.')],
  ];
  const name = t('加到手机桌面', 'Add to home screen');
  const close = () => { dialog.current?.close(); setShown(false); setCopied(false); };
  const copy = () => navigator.clipboard.writeText(location.origin + location.pathname).then(() => setCopied(true), () => {});
  const button = <button type="button" className={'mp-button' + (card ? '' : ' mp-home-button')} onClick={start}>{name}</button>;
  return (
    <>
      {card ? <Card title={name}><p>{t('以后点桌面图标就能打开后台，不用再找网址。', 'Open the portal from an icon next time, without looking for the address.')}</p>{button}</Card> : button}
      {shown && (
        <dialog ref={dialog} className="mp-dialog mp-home" aria-label={name} onClose={close} onClick={event => { if (event.target === dialog.current) close(); }}>
          <h2>{way === 'in-app' ? t('先用手机浏览器打开', 'Open it in your browser first') : name}</h2>
          <ol>{steps.map(([picture, text], i) => <li key={i}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={pictures[picture]} /></svg><span>{text}</span></li>)}</ol>
          <div className="mp-actions">
            {way === 'in-app' && <button type="button" className="mp-button" onClick={copy}>{copied ? t('已复制', 'Copied') : t('复制网址', 'Copy the address')}</button>}
            <button type="button" className="mp-button mp-main" onClick={close}>{t('知道了', 'Got it')}</button>
          </div>
        </dialog>
      )}
    </>
  );
}
