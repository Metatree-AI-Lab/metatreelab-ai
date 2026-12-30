import ModelMark from './ModelMark';
import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react';
import { chatModels, count, leftOf, startWith, type AiModel, type AiOwn, type Message } from './ai';
import Markdown from './Markdown';
import { dateTime } from './text';
import { Card, useLang } from './ui';

export type AiSend = (messages: Message[], model: string, onText: (text: string) => void, signal: AbortSignal) => Promise<void>;
/** Resolves to the address of a picture. */
export type AiDraw = (prompt: string, model: string) => Promise<string>;
type Turn = Message & { picture?: string; stopped?: boolean };

/** Talking to a model. It holds no requests: `send` and `draw` come from the page around it. */
export default function AiChat({ own, models, send, draw, explain, note, remember }: {
  own: AiOwn; models: AiModel[]; send: AiSend; draw: AiDraw; explain: (error: unknown) => string; note?: string;
  /** Where the last model chosen is kept, if anywhere. */
  remember?: Storage;
}) {
  const { lang, t } = useLang();
  const mine = models.filter(model => own.models.includes(model.id));
  const image = own.images > 0 ? mine.find(model => model.kind === 'image') : undefined;
  const [model, setModel] = useState(() => remember?.getItem('mp-ai-model') ?? '');
  const [before] = useState(model);
  const texts = chatModels(own, models, before);
  const [drawing, setDrawing] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [running, setRunning] = useState<AbortController>();
  const end = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const chosen = startWith(own, texts, model);
  useEffect(() => () => running?.abort(), [running]);
  useEffect(() => { if (follow.current && turns.length) end.current?.scrollIntoView({ block: 'nearest' }); }, [turns]);

  async function submit(event?: SubmitEvent) {
    event?.preventDefault();
    const content = text.trim();
    if (!content || running) return;
    const earlier = turns;
    const control = new AbortController();
    const asked: Turn = { role: 'user', content };
    setText('');
    setProblem('');
    setRunning(control);
    setTurns([...earlier, asked, { role: 'assistant', content: '' }]);
    let answer = '';
    try {
      if (drawing && image) {
        const picture = await draw(content, image.id);
        setTurns([...earlier, asked, { role: 'assistant', content: '', picture }]);
      } else {
        const history = [...earlier, asked].filter(turn => turn.content).map(({ role, content }) => ({ role, content }));
        await send(history, chosen, part => {
          answer += part;
          setTurns([...earlier, asked, { role: 'assistant', content: answer }]);
        }, control.signal);
      }
    } catch (error) {
      if (answer) setTurns([...earlier, asked, { role: 'assistant', content: answer, stopped: true }]);
      else {
        // Nothing came back, so the question goes back into the field.
        setTurns(earlier);
        setText(content);
      }
      if (!control.signal.aborted) setProblem(explain(error));
    } finally {
      setRunning(undefined);
    }
  }
  const key = (event: KeyboardEvent) => {
    // Enter also confirms Chinese input, which must not send.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); }
  };
  const left = leftOf(own);
  return (
    <Card wide title={t('和 AI 对话', 'Chat with AI')} action={<span className="mp-small">{t(`本月还剩 ${count(left)} 积分`, `${count(left)} credits left this month`)}</span>}>
      <div className="mp-chat" onScroll={event => { const box = event.currentTarget; follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80; }}>
        {!turns.length && <p>{note ?? t('想问什么直接写。对话只留在这个页面，刷新或关掉就没了。我们不保存内容，公司也看不到。写的内容会交给所选模型的供应商来生成回答。', 'Ask anything. The conversation stays on this page only and is gone once you close or reload it. We do not keep it and your company cannot see it. What you write goes to the provider of the model you choose, which generates the answer.')}</p>}
        {turns.map((turn, n) => (
          <div key={n} className={'mp-turn mp-' + turn.role}>
            <span className="mp-visually-hidden">{turn.role === 'user' ? t('你：', 'You: ') : 'AI: '}</span>
            {turn.role === 'user' ? <p className="mp-said">{turn.content}</p>
              : turn.picture ? <figure><img src={turn.picture} alt={turns[n - 1]?.content ?? ''} width="1024" height="1024" /><a className="mp-button" href={turn.picture} download="image.png">{t('下载图片', 'Download image')}</a></figure>
              : turn.content ? <Markdown text={turn.content} />
              : <p role="status">{drawing ? t('正在画，大约要一分钟…', 'Drawing, this takes about a minute…') : t('正在想…', 'Thinking…')}</p>}
            {turn.stopped && <p className="mp-small">{t('回答到这里停了，已经生成的部分会扣积分。', 'The answer stopped here. The part you see uses credits.')}</p>}
          </div>
        ))}
        <div ref={end} />
      </div>
      <p role="alert" className="mp-error">{problem}</p>
      <form className="mp-ask" onSubmit={submit}>
        <label><span className="mp-visually-hidden">{t('你的问题', 'Your message')}</span>
          <textarea rows={3} value={text} onChange={event => setText(event.target.value)} onKeyDown={key} placeholder={drawing ? t('描述想要的图片', 'Describe the image you want') : t('写下你的问题，按回车发送', 'Write your message and press Enter')} />
        </label>
        <div className="mp-bar">
          <div className="mp-actions-left">
            <label className="mp-model">{t('模型', 'Model')}<ModelMark id={drawing && image ? image.id : chosen} />
              <select value={drawing && image ? image.id : chosen} disabled={drawing} onChange={event => { setModel(event.target.value); remember?.setItem('mp-ai-model', event.target.value); }}>
                {(drawing && image ? [image] : texts).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            {image && <button type="button" className="mp-button" aria-pressed={drawing} disabled={Boolean(running)} onClick={() => setDrawing(!drawing)}>{t(`生成图片（剩 ${own.images - own.imagesUsed} 张）`, `Make an image (${own.images - own.imagesUsed} left)`)}</button>}
          </div>
          <div className="mp-actions">
            {turns.length > 0 && <button type="button" className="mp-button" disabled={Boolean(running)} onClick={() => { setTurns([]); setProblem(''); }}>{t('新对话', 'New chat')}</button>}
            {running && !drawing ? <button type="button" className="mp-button" onClick={() => running.abort()}>{t('停止', 'Stop')}</button>
              : <button className="mp-button mp-main" disabled={!text.trim() || Boolean(running) || (!chosen && !drawing)}>{t('发送', 'Send')}</button>}
          </div>
        </div>
      </form>
      <p className="mp-small">{t(`AI 会出错，重要的内容请自己核对。对话越长，每次用的积分越多，换话题时点“新对话”。积分 ${dateTime(own.monthEnd, lang)} 重新算，用不完不结转。`, `AI makes mistakes, so check anything important. Longer conversations use more credits each time, so start a new chat when you change the subject. Credits start again on ${dateTime(own.monthEnd, lang)} and unused ones do not carry over.`)}</p>
    </Card>
  );
}
