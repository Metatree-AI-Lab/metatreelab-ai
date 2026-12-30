import { makerOf, markOf } from '../data/makers';

export type CatalogueModel = { id: string; name: string; kind: string; from: string };
export type Catalogue = { plans?: { id: string; name: string }[]; models?: CatalogueModel[] };
let answer: Promise<Catalogue | undefined> | undefined;
/** The models change with availability, so they come from the server. Asked once per page. */
export const catalogue = (url: string): Promise<Catalogue | undefined> => (answer ??= fetch(url, { credentials: 'omit' }).then(r => (r.ok ? r.json() : undefined)).catch(() => undefined));

/** The mark of a model's maker, or nothing when it is not known. */
export function mark(model: string): HTMLImageElement[] {
  const maker = makerOf(model);
  return maker ? [Object.assign(new Image(24, 24), { className: 'model-mark', alt: maker.maker, src: markOf(maker), decoding: 'async' })] : [];
}
