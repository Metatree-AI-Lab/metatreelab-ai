import { useCallback, useEffect, useState } from 'react';
import { errorText } from './errors';
import { measure, type Speed, type SpeedStep, type SpeedTicket } from './speed';
import SpeedDesk from './SpeedDesk';
import type { Tools } from './types';
import { Card, useLang } from './ui';

export default function SpeedView({ api, tools: { request } }: { api: string; tools: Pick<Tools, 'request'> }) {
  const { t } = useLang();
  const [data, setData] = useState<Speed>();
  const [step, setStep] = useState<SpeedStep>();
  const [problem, setProblem] = useState('');
  const load = useCallback(async () => setData(await request<Speed>('/business/speed')), [request]);
  const show = useCallback(() => load().catch(error => setProblem(errorText(error, t))), [load]);
  useEffect(() => {
    void show();
    // People switch the VPN on or off in another window and come back.
    const back = () => { if (!document.hidden) void load().catch(() => {}); };
    document.addEventListener('visibilitychange', back);
    addEventListener('focus', back);
    addEventListener('online', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      removeEventListener('focus', back);
      removeEventListener('online', back);
    };
  }, [show, load]);
  async function test() {
    setProblem('');
    setStep('latency');
    try {
      const ticket = await request<SpeedTicket>('/business/speed', 'POST');
      const values = await measure(api, ticket, setStep);
      await request(`/business/speed/${ticket.id}/result`, 'POST', values);
    } catch (error) { setProblem(errorText(error, t)); }
    finally {
      await load().catch(() => {});
      setStep(undefined);
    }
  }
  return <>
    {problem && <p role="alert" className="mp-error">{problem}</p>}
    {data ? <SpeedDesk data={data} step={step} test={() => void test()} />
      : problem ? <div className="mp-grid"><Card wide title={t('没有读到', 'Not loaded')}><button type="button" className="mp-button" onClick={() => { setProblem(''); void show(); }}>{t('重试', 'Try again')}</button></Card></div>
      : <p role="status">{t('正在读取…', 'Loading…')}</p>}
  </>;
}
