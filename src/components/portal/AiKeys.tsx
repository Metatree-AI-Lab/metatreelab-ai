import { useEffect, useState, type SubmitEvent } from 'react';
import type { AiKey } from './ai';
import { dateTime } from './text';
import type { Tools } from './types';
import { Card, Copy, Table, useLang } from './ui';

const path = '/business/ai/keys';

/** Keys for the employee's own tools. A key is shown once and never kept here. */
export default function AiKeys({ address, model, tools }: { address: string; model?: string; tools: Tools }) {
  const { lang, t } = useLang();
  const [keys, setKeys] = useState<AiKey[]>();
  const [secret, setSecret] = useState('');
  const load = () => tools.request<{ keys: AiKey[] }>(path).then(({ keys }) => setKeys(keys), () => setKeys([]));
  useEffect(() => { void load(); }, []);

  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    if (await tools.act(async () => {
      setSecret((await tools.request<{ secret: string }>(path, 'POST', { name })).secret);
    }, t('密钥建好了，现在就复制，之后不再显示。', 'The key is ready. Copy it now, it is not shown again.'))) form.reset();
    await load();
  }
  async function end(key: AiKey) {
    if (!await tools.ask({
      title: t(`停用密钥“${key.name}”？`, `End the key “${key.name}”?`),
      body: t('用这把密钥的工具马上不能再连，停用后不能恢复。', 'Tools with this key stop working at once. It cannot be turned on again.'),
      action: t('停用', 'End key'),
    })) return;
    await tools.act(() => tools.request(`${path}/${key.id}`, 'DELETE'), t('密钥已停用。', 'The key has ended.'));
    await load();
  }
  return (
    <Card wide title={t('我的密钥', 'My keys')}>
      <p>{t('想在编程工具或自己的程序里用 AI，建一把密钥填进去就行。它和这里用的是同一份积分。', 'To use AI in a coding tool or your own program, create a key and enter it there. It uses the same credits as this page.')}</p>
      {secret && <>
        <pre>{secret}</pre>
        <div className="mp-actions-left"><Copy text={secret} label={t('复制密钥', 'Copy key')} /><button type="button" className="mp-button" onClick={() => setSecret('')}>{t('我存好了', 'I have saved it')}</button></div>
        <p className="mp-warn">{t('这把密钥只给你自己用，别发给别人，也别写进代码仓库。', 'This key is for you only. Do not share it or put it in a code repository.')}</p>
      </>}
      <form className="mp-form mp-inline" onSubmit={create}>
        <label>{t('名称', 'Name')}<input name="name" maxLength={60} pattern=".*\S.*" autoComplete="off" placeholder={t('比如“我的笔记本”', 'For example “My laptop”')} required /></label>
        <button className="mp-button" disabled={tools.busy || (keys?.length ?? 0) >= 5}>{t('新建密钥', 'Create key')}</button>
      </form>
      {keys && keys.length > 0 && <Table label={t('我的密钥', 'My keys')} rows={keys} id={key => key.id} columns={[
        { name: t('名称', 'Name'), cell: key => <><b>{key.name}</b><small>mta_…{key.tail}</small></> },
        { name: t('建立时间', 'Created'), cell: key => dateTime(key.createdAt, lang) },
        { name: t('最近使用', 'Last used'), cell: key => key.lastUsedAt ? dateTime(key.lastUsedAt, lang) : t('还没用过', 'Never') },
        { name: t('操作', 'Action'), cell: key => <button type="button" className="mp-button" disabled={tools.busy} onClick={() => void end(key)}>{t('停用', 'End')}</button> },
      ]} />}
      <details className="mp-help"><summary>{t('怎么填进工具', 'How to set up a tool')}</summary>
        <ol>
          <li>{t('接口地址填：', 'Enter this address: ')}<code>{address}</code></li>
          <li>{t('密钥填刚才复制的那一串。', 'Enter the key you copied.')}</li>
          <li>{t('模型填页面上“模型”里的名字，比如 ', 'Enter the name of a model, for example ')}<code>{model}</code></li>
        </ol>
        <p>{t('支持 Chat Completions、Responses 和 Messages 三种接口格式。', 'Chat Completions, Responses and Messages formats work.')}</p>
      </details>
    </Card>
  );
}
