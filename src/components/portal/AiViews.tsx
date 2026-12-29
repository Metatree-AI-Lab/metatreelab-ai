import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { aiSeatActions } from './actions';
import type { Activity, AiOverview, Usage as UsageData } from './ai';
import AiChat from './AiChat';
import AiKeys from './AiKeys';
import AiSeats from './AiSeats';
import { errorText } from './errors';
import type { Admin, Tools } from './types';
import { Card, useLang } from './ui';
import UsageDesk from './UsageDesk';
import { lastDays } from './usage';

/** Connects the AI and usage cards to the server. */
export function AiView({ ai, tools }: { ai: AiOverview | null; tools: Tools }) {
  const { t } = useLang();
  if (!ai) return <Closed />;
  const { mine, models, keys } = ai;
  if (!mine) return (
    <div className="mp-grid"><Card wide title={t('还没有 AI 席位', 'No AI seat yet')}>
      <p>{ai.admin ? t('给自己也分一个席位，就能在这里和 AI 对话。', 'Give yourself a seat to chat with AI here.') : t('请让企业管理员给你分一个席位，分好后回到这个页面就能用。', 'Ask your company administrator for a seat, then come back to this page.')}</p>
      {ai.admin && <button type="button" className="mp-button mp-main" onClick={() => tools.go({ view: 'ai-seats' })}>{t('去管理席位', 'Manage seats')}</button>}
    </Card></div>
  );
  const image = models.find(model => model.kind === 'image');
  return (
    <div className="mp-grid">
      <AiChat remember={localStorage} own={mine} models={models} explain={error => errorText(error, t)}
        send={async (messages, model, onText, signal) => {
          try {
            await tools.stream('/business/ai/chat', { model, messages, requestId: crypto.randomUUID() }, part => {
              const text = (part as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content;
              if (text) onText(text);
            }, signal);
          } finally { void tools.refresh().catch(() => {}); }
        }}
        draw={async (prompt, model) => {
          try {
            const { data } = await tools.request<{ data: { b64_json: string }[] }>('/business/ai/images', 'POST', { prompt, model, requestId: crypto.randomUUID() });
            return 'data:image/png;base64,' + data[0].b64_json;
          } finally { void tools.refresh().catch(() => {}); }
        }} />
      {keys.address && <AiKeys address={keys.address} model={mine.keyModel ?? mine.models.find(id => id !== image?.id)} tools={tools} />}
    </div>
  );
}

export function AiSeatsView({ ai, people, tools }: Pick<Admin, 'ai' | 'people' | 'tools'>) {
  return ai ? <AiSeats ai={ai} people={people} tools={tools} actions={aiSeatActions(tools)} /> : <Closed />;
}

function Closed() {
  const { t } = useLang();
  return <div className="mp-grid"><Card wide title={t('暂未开放', 'Not open yet')}><p>{t('AI 会员还没有开放。', 'AI membership is not open yet.')}</p></Card></div>;
}

/** `own`: the signed-in person's usage, the same data the company sees about them. */
export function UsageView({ own, company, tools, children }: { own?: boolean; company: string; tools: Tools; children?: ReactNode }) {
  const { t } = useLang();
  const [range, setRange] = useState(() => lastDays(30));
  const [data, setData] = useState<UsageData>();
  const [log, setLog] = useState<{ rows: Activity[]; more: boolean }>();
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const { request } = tools;
  const load = useCallback(async () => {
    setLoading(true);
    setProblem('');
    try { setData(await request<UsageData>(`/business/monitor${own ? '/me' : ''}?` + new URLSearchParams(range))); }
    catch (error) { setProblem(errorText(error, t)); }
    finally { setLoading(false); }
  }, [request, own, range]);
  const older = useCallback(async (before?: string) => {
    const page = await request<{ rows: Activity[]; more: boolean }>('/business/monitor/activity' + (before ? '?before=' + before : ''));
    setLog(known => ({ more: page.more, rows: [...(before ? known?.rows ?? [] : []), ...page.rows] }));
  }, [request]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!own) older().catch(() => {}); }, [own, older]);
  if (!data) return problem
    ? <div className="mp-grid"><Card wide title={t('没有读到', 'Not loaded')}><p role="alert">{problem}</p><button type="button" className="mp-button" onClick={() => void load()}>{t('重试', 'Try again')}</button></Card></div>
    : <p role="status">{t('正在读取…', 'Loading…')}</p>;
  return <>
    {problem && <p role="alert" className="mp-error">{problem}</p>}
    <UsageDesk data={data} range={range} setRange={setRange} company={company} own={own} loading={loading} activity={own ? undefined : log?.rows} more={log?.more ? () => void older(log.rows.at(-1)!.id).catch(error => setProblem(errorText(error, t))) : undefined}>{children}</UsageDesk>
  </>;
}
