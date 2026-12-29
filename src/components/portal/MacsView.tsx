import { useState } from 'react';
import { macActions } from './actions';
import { ApiError, type Macs } from './api';
import { errorText } from './errors';
import MacHours, { BuyHours } from './MacHours';
import MacConnect from './MacConnect';
import MacRecords, { ongoing } from './MacRecords';
import MacRunCard from './MacRunCard';
import MacTraffic from './MacTraffic';
import { dateTime } from './text';
import type { Admin, Tools } from './types';
import { useLang } from './ui';

export default function MacsView({ macs, ledger, tools }: Admin) {
  return <MacDesk macs={macs} balance={ledger.balanceCents} tools={tools} />;
}

/** `balance` is null for an employee, who may use the hours but does not see or spend money. */
export function MacDesk({ macs, balance, tools }: { macs: Macs; balance: number | null; tools: Tools }) {
  const { lang, t } = useLang();
  const [model, setModel] = useState(macs.models[0]?.id);
  // The wrong model would be paid for without a way back, so the form follows the Mac that needs hours.
  const buy = balance === null || !macs.available ? undefined : (id: string) => {
    setModel(id);
    document.getElementById('buy-hours')?.scrollIntoView();
  };
  const actions = macActions(tools);
  return (
    <div className="mp-grid">
      {macs.runs.filter(run => ongoing(run)).map(run => <MacRunCard key={run.id} run={run} macs={macs} tools={tools} actions={actions} buy={buy}><MacConnect run={run} macs={macs} tools={tools} /></MacRunCard>)}
      <MacHours macs={macs} tools={tools} actions={actions} admin={balance !== null}>
        {macs.bookings?.filter(item => item.state === 'failed' && Date.now() - Date.parse(item.scheduledAt) < 7 * 86_400_000).map(item => (
          <p key={item.id} className="mp-small">{t(`${dateTime(item.scheduledAt, lang)} 的预约没有开成，没有扣小时数。`, `The start scheduled for ${dateTime(item.scheduledAt, lang)} did not happen. No hours were taken. `)}{item.failure && errorText(new ApiError(-1, item.failure), t)}</p>
        ))}
      </MacHours>
      {typeof macs.traffic?.includedBytes === 'number' && <MacTraffic traffic={macs.traffic} />}
      {balance !== null && <BuyHours macs={macs} balance={balance} tools={tools} actions={actions} chosen={model} choose={setModel} />}
      <MacRecords runs={macs.runs} minStartHours={macs.rules.minStartHours} />
    </div>
  );
}
