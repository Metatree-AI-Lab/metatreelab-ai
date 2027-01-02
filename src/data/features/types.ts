import type { Locale } from '../../config/site';

export type Text = Record<Locale, string>;
/** Chinese first, then English. */
export type Pair = readonly [zh: string, en: string];

/**
 * live: works today in the client portal.
 * app: part of the Metatree VPN desktop app, which cannot be downloaded yet.
 * closed: built, and not open to customers yet.
 */
export type FeatureStatus = 'live' | 'app' | 'closed';
export type FeatureGroupId = 'connect' | 'account' | 'plans' | 'team' | 'ai' | 'mac' | 'money';
/** Where the main button goes. `portal:x` opens that view of the client portal. */
export type FeatureAction = 'individual' | 'team' | 'dedicated' | 'vpn' | 'ai' | 'mac' | 'guide' | `portal:${string}`;
/** The part of the page a visitor can try. */
export type FeatureTry = 'link' | 'connect' | 'route' | 'terminal' | 'config' | 'topup' | 'upgrade' | 'traffic' | 'seats' | 'budget' | 'mac';

export type Feature = {
  slug: string;
  group: FeatureGroupId;
  status: FeatureStatus;
  /** As it is called in the index and in links. */
  name: Pair;
  /** One line under the name in the index. */
  line: Pair;
  title: Pair;
  description: Pair;
  h1: Pair;
  lead: Pair;
  /** What the picture shows, for people who cannot see it. */
  shotAlt: Pair;
  who: Pair;
  get: readonly Pair[];
  steps: readonly Pair[];
  plans: Pair;
  limits: readonly Pair[];
  /** What to do until this opens. Only for `app` and `closed`. */
  today?: Pair;
  tryIt?: FeatureTry;
  action: FeatureAction;
  related: readonly string[];
};
/** A function that already has a page of its own elsewhere on the site. */
export type FeatureLink = { path: string; group: FeatureGroupId; name: Pair; line: Pair };
