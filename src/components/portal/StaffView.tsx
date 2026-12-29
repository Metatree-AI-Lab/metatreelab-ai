import { staffActions } from './actions';
import StaffDesk from './StaffDesk';
import type { Admin } from './types';
import { useLang } from './ui';

export default function StaffView({ plans, macs, people, tools }: Admin) {
  const { lang } = useLang();
  return <StaffDesk plans={plans} people={people} mac={{ allowed: macs.access?.allowedUserIds }} tools={tools} actions={staffActions(tools, lang)} />;
}
