import { useLang } from './ui';

/** What to know before opening the desktop. */
export default function DesktopNotes() {
  const { t } = useLang();
  return (
    <ul className="mp-points mp-small">
      <li>{t('在新标签页里直接用，不用装软件，也不用输密码。Windows、Mac 和 iPad 的浏览器都行。', 'Opens in a new tab with nothing to install and no password to type, in browsers on Windows, Mac and iPad.')}</li>
      <li>{t('可以全屏、复制粘贴、上传和下载文件。', 'Full screen, copy and paste, and file upload and download all work.')}</li>
      <li>{t('关掉标签页只是断开，还在扣小时数。不用了请点“暂停”。', 'Closing the tab only disconnects you, and hours are still taken. Choose Pause when you stop.')}</li>
      <li>{t('网络断了不丢工作，重新打开就回到原来的画面。桌面同时只能一个人用。', 'If your network drops, nothing is lost: open it again to return to the same screen. One person can use the desktop at a time.')}</li>
    </ul>
  );
}
