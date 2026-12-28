import type { ReactNode } from 'react';

export type PlanId = 'team-vpn' | 'dedicated-vpn';
export type Seat = { id: string; name: string; email: string; status: 'assigned' | 'invited' };
export type Person = { id: string; name: string; email: string; admin?: boolean; inactive?: boolean };

type Machine = { model: string; region: string; name: string };
export type MacModel = {
  id: string; region: string; name: string; dayCents: number;
  /** From this many hours at once, this percentage is paid. Ascending. */
  discounts: { hours: number; percent: number }[];
};
export type MacRun = Machine & {
  id: string;
  state: 'starting' | 'running' | 'paused' | 'stopped';
  usedMinutes: number;
  /** Taken from the hours for this session so far. */
  chargedMinutes: number;
  /** Taken already and not used yet. */
  reservedMinutes: number;
  startedAt?: string;
  endedAt?: string;
  /** When the hours run out, if that is near. */
  endsAt?: string;
  /** When the current 24 hours of the machine end. */
  windowEndsAt?: string;
  /** Kept past the 24 hours, against a minimum of hours per day. */
  keepMachine: boolean;
  /** The hours ran out: add more before this, or the Mac is shut down. */
  graceUntil?: string;
  stopReason?: 'user' | 'hours' | 'held';
};
export type MacTraffic = { includedBytes: number; usedBytes: number };
export type Macs = {
  hours: (Machine & { minutesLeft: number })[];
  disks: (Machine & { keepUntil: string })[];
  runs: MacRun[];
  traffic?: MacTraffic;
};
export type MacActions = Record<'start' | 'pause' | 'resume' | 'stop', (id: string) => void> & {
  add: (model: string, hours: number) => void;
  keep: (id: string, keepMachine: boolean) => void;
};

export type Question = { title: string; body: ReactNode; action: string; /** A second choice. */ other?: string };
export type Tools = {
  /** Shows what just happened. */
  say: (text: string, bad?: boolean) => void;
  ask: (question: Question) => Promise<boolean | 'other'>;
};
