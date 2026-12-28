import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Question, Tools } from './types';
import { useLang } from './ui';

/** The message bar and the question box of a walkthrough. Everything stays in the browser's memory. */
export function usePage(): { tools: Tools; status: ReactNode; dialog: ReactNode; clear: () => void } {
  const { t } = useLang();
  const [notice, setNotice] = useState<{ text: string; bad: boolean }>();
  const [question, setQuestion] = useState<Question>();
  const answer = useRef<(yes: boolean | 'other') => void>(undefined);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (question) box.current?.showModal(); }, [question]);
  const settle = (yes: boolean | 'other') => {
    answer.current?.(yes);
    answer.current = undefined;
    // Closed before it goes, so the keyboard returns to the button that asked.
    box.current?.close();
    setQuestion(undefined);
  };
  return {
    tools: {
      say: (text, bad = false) => setNotice({ text, bad }),
      ask: next => new Promise(resolve => { answer.current = resolve; setQuestion(next); }),
    },
    clear: () => setNotice(undefined),
    status: (
      <div role="status" className={'dm-notice' + (notice?.bad ? ' dm-bad' : '')} hidden={!notice}>
        <span>{notice?.text}</span>
        <button type="button" className="dm-link" onClick={() => setNotice(undefined)}>{t('关闭', 'Close')}</button>
      </div>
    ),
    dialog: question && (
      <dialog ref={box} className="dm-dialog" aria-labelledby="dm-question" onClose={() => settle(false)}>
        <h3 id="dm-question">{question.title}</h3>
        {typeof question.body === 'string' ? <p>{question.body}</p> : question.body}
        <div className="dm-actions dm-end">
          <button type="button" className="dm-button" onClick={() => settle(false)}>{t('取消', 'Cancel')}</button>
          {question.other && <button type="button" className="dm-button" onClick={() => settle('other')}>{question.other}</button>}
          <button type="button" className="dm-button dm-main" onClick={() => settle(true)}>{question.action}</button>
        </div>
      </dialog>
    ),
  };
}

type GuideProps = { label: string; steps: string[]; step: number; title: string; children: ReactNode; restart?: () => void };
/** Where the visitor is, and what to do next. Takes the keyboard when the button that was used is gone. */
export function Guide({ label, steps, step, title, children, restart }: GuideProps) {
  const { t } = useLang();
  const box = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    // A button that is gone or disabled only gives up the keyboard after the page is drawn.
    const timer = setTimeout(() => {
      const { activeElement } = document;
      if (!activeElement || activeElement === document.body || activeElement.matches(':disabled')) box.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [title]);
  return (
    <section ref={box} className="dm-card dm-guide" tabIndex={-1} aria-label={label}>
      <ol className="dm-steps">
        {steps.map((name, i) => <li key={name} data-done={i < step || undefined} aria-current={i === step ? 'step' : undefined}>{name}</li>)}
      </ol>
      <div aria-live="polite"><h3>{title}</h3></div>
      {children}
      {restart && <button type="button" className="dm-link" onClick={restart}>{t('从头再来', 'Start again')}</button>}
    </section>
  );
}
