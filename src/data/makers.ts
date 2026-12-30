/**
 * The makers of the models and their own marks, unchanged. Sources, 2026-12-30: Claude Spark from Anthropic's press kit,
 * the white OpenAI Blossom from openai.com/brand (only its empty border is cropped), the symbol of the logo on
 * minimax.io, and the Doubao picture from doubao.com. The partner badges in /partners/ are for the partner lines only.
 */
export const makers = [
  { id: 'claude', name: 'Claude', maker: 'Claude', models: /^claude-/ },
  { id: 'openai', name: 'GPT', maker: 'OpenAI', models: /^(gpt|o\d|codex|chatgpt)-?/ },
  { id: 'minimax', name: 'MiniMax', maker: 'MiniMax', models: /^minimax-/i },
  { id: 'doubao', name: 'Doubao', maker: 'Doubao', models: /^doubao-/ },
] as const;
export type Maker = (typeof makers)[number];
/** Nothing for a maker whose mark is not here, so a new one never gets a wrong mark. */
export const makerOf = (model: string): Maker | undefined => makers.find(({ models }) => models.test(model));
const files: Record<Maker['id'], string> = { claude: 'claude.svg', openai: 'openai.svg', minimax: 'minimax.webp', doubao: 'doubao.webp' };
export const markOf = ({ id }: Pick<Maker, 'id'>) => `/models/${files[id]}`;
/** The makers that have at least one of these models, in the order above. */
export const makersOf = (models: { id: string }[]) => makers.filter(maker => models.some(model => makerOf(model.id) === maker));
