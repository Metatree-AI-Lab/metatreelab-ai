/**
 * What a model is good for, by family, so a new version of a known model needs nothing here: the server's list
 * alone decides which models are shown. Sources: the makers' own model pages, checked 2026-12-29
 * (platform.claude.com/docs/en/about-claude/models, developers.openai.com/api/docs/models).
 */
export const modelGroups = [
  { id: 'deep', zh: '写代码和复杂分析', en: 'Coding and complex analysis' },
  { id: 'daily', zh: '日常对话和写作', en: 'Everyday chat and writing' },
  { id: 'fast', zh: '快、便宜', en: 'Fast and low-cost' },
  { id: 'image', zh: '生成图片', en: 'Making images' },
] as const;
export type ModelGroup = (typeof modelGroups)[number]['id'];
type About = { group: ModelGroup; zh: string; en: string };

const families: [RegExp, About][] = [
  [/^claude-opus-/, { group: 'deep', zh: '写代码、改程序，读长文档后做分析', en: 'Writing and fixing code, and analysing long documents' }],
  [/^claude-fable-/, { group: 'deep', zh: '最难的推理和步骤很多的任务，用的积分也最多', en: 'The hardest reasoning and tasks with many steps, for the most credits' }],
  [/^gpt-.*-astra$/, { group: 'deep', zh: '复杂的程序、网页设计和资料研究', en: 'Complex code, web page design and research' }],
  [/^claude-sonnet-/, { group: 'daily', zh: '写邮件和方案、翻译、总结会议记录', en: 'Emails, proposals, translation and meeting summaries' }],
  [/^gpt-.*-(sol|terra)$/, { group: 'daily', zh: '日常提问、写作、整理表格和写小段代码', en: 'Everyday questions, writing, tidying tables and short pieces of code' }],
  [/^doubao-/, { group: 'daily', zh: '中文写作、改文案和总结资料', en: 'Writing in Chinese, editing copy and summarising' }],
  [/^claude-haiku-/, { group: 'fast', zh: '给内容分类、从文字里挑信息、改短文', en: 'Sorting text, picking out facts and editing short pieces' }],
  [/^gpt-.*-luna$/, { group: 'fast', zh: '随手一问、翻译短句、大量重复的小任务', en: 'Quick questions, short translations and many small repeated tasks' }],
  [/^minimax-/, { group: 'daily', zh: '日常问答、写短文案和翻译', en: 'Everyday questions, short copy and translation' }],
];
export function aboutModel({ id, kind }: { id: string; kind: string }): About {
  if (kind === 'image') return { group: 'image', zh: '海报图、商品图和文章配图', en: 'Posters, product pictures and article images' };
  return families.find(([family]) => family.test(id))?.[1] ?? { group: 'daily', zh: '日常对话和写作', en: 'Everyday chat and writing' };
}
/** Only the groups that have models, in the order above; the server's order stays within each. */
export const groupModels = <M extends { id: string; kind: string }>(models: M[]) =>
  modelGroups.map(group => ({ ...group, models: models.filter(model => aboutModel(model).group === group.id) })).filter(group => group.models.length);

const digits = (value: number) => 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
/** An estimate shows two digits. */
export const roughly = (credits: number) => Math.round(credits / digits(credits)) * digits(credits);

/** Shown wherever the models or the accounts are offered. */
export const noDistillation = {
  zh: '不得用本服务或模型的输出蒸馏、训练或微调其他模型。',
  en: 'You must not use this service or model outputs for model distillation, or to train or fine-tune other models.',
} as const;
