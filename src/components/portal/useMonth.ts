import { useEffect, useState } from 'react';
import type { Ledger } from './ledger';

/** Loads history back to the start of the month, or all of it without one. */
export function useMonth(ledger: Ledger, month?: string) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let left = false;
    setFailed(false);
    ledger.loadUntil(() => left || ledger.covers(month)).catch(() => { if (!left) setFailed(true); });
    return () => { left = true; };
  }, [ledger, month, attempt]);
  return { ready: ledger.covers(month), failed, retry: () => setAttempt(value => value + 1) };
}
