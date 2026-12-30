import { makerOf, markOf } from '../../data/makers';

/** The mark of the model's maker, next to its name. */
export default function ModelMark({ id = '' }: { id?: string }) {
  const maker = makerOf(id);
  return maker ? <img className="model-mark" src={markOf(maker)} alt={maker.maker} width="24" height="24" decoding="async" /> : null;
}
