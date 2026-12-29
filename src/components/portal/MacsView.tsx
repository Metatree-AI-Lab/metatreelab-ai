import { useState, type ReactNode } from 'react';
import { macActions } from './actions';
import { ApiError, type Macs } from './api';
import { errorText } from './errors';
import MacApply, { firstChoice } from './MacApply';
import MacHours from './MacHours';
import MacConnect from './MacConnect';
import MacRecords, { ongoing } from './MacRecords';
import MacRunCard from './MacRunCard';
import MacTraffic from './MacTraffic';
import { dateTime } from './text';
import type { Admin, Tools } from './types';
import { useLang } from './ui';

export default function MacsView({ macs, ledger, company, query, tools }: Admin) {
  const [choice, choose] = useState(() => firstChoice(query, macs));
  // The wrong model would be paid for without a way back, so the form follows the Mac that needs hours.
  const buy = macs.available ? (model: string) => {
    tools.go({ view: 'macs' }, true);
    choose({ ...choice, model });
    document.getElementById('buy-hours')?.scrollIntoView();
  } : undefined;
  return <MacDesk macs={macs} admin tools={tools} buy={buy}
    offer={<MacApply macs={macs} balance={ledger.balanceCents ?? 0} company={company} query={query} choice={choice} choose={choose} actions={macActions(tools)} tools={tools} />} />;
}

/** An employee may use the hours but does not see or spend money, so there is no offer. */
export function MacDesk({ macs, tools, admin = false, buy, offer }: { macs: Macs; tools: Tools; admin?: boolean; buy?: (model: string) => void; offer?: ReactNode }) {
  const { lang, t } = useLang();
  const actions = macActions(tools);
  const failed = macs.bookings?.filter(item => item.state === 'failed' && Date.now() - Date.parse(item.scheduledAt) < 7 * 86_400_000) ?? [];
  // A new customer only sees what they can choose. The rest appears once there is something in it.
  const used = macs.hours.length > 0 || failed.length > 0;
  return (
    <div className="mp-grid">
      {macs.runs.filter(run => ongoing(run)).map(run => <MacRunCard key={run.id} run={run} macs={macs} tools={tools} actions={actions} buy={buy}><MacConnect run={run} macs={macs} tools={tools} /></MacRunCard>)}
      {(used || !offer) && <MacHours macs={macs} tools={tools} actions={actions} admin={admin}>
        {failed.map(item => (
          <p key={item.id} className="mp-small">{t(`${dateTime(item.scheduledAt, lang)} 的预约没有开成，没有扣小时数。`, `The start scheduled for ${dateTime(item.scheduledAt, lang)} did not happen. No hours were taken. `)}{item.failure && errorText(new ApiError(-1, item.failure), t)}</p>
        ))}
      </MacHours>}
      {used && typeof macs.traffic?.includedBytes === 'number' && <MacTraffic traffic={macs.traffic} />}
      {offer}
      {macs.runs.some(run => !ongoing(run)) && <MacRecords runs={macs.runs} minStartHours={macs.rules.minStartHours} />}
    </div>
  );
}
