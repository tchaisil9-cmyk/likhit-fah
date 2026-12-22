import type { EventCategory, EventDefinition } from '../../types/game';
import { CHILDHOOD_EVENTS } from './childhood';
import { YOUTH_EVENTS } from './youth';
import { COURT_EVENTS } from './court';
import { JIANGHU_EVENTS } from './jianghu';
import { COMMERCE_EVENTS } from './commerce';
import { CLAN_EVENTS } from './clan';
import { UNDERWORLD_EVENTS } from './underworld';
import { CHAIN_EVENTS } from './chains';

export {
  CHILDHOOD_EVENTS,
  YOUTH_EVENTS,
  COURT_EVENTS,
  JIANGHU_EVENTS,
  COMMERCE_EVENTS,
  CLAN_EVENTS,
  UNDERWORLD_EVENTS,
  CHAIN_EVENTS,
};

export const EVENTS_BY_CATEGORY: Record<EventCategory, EventDefinition[]> = {
  childhood: CHILDHOOD_EVENTS,
  youth: YOUTH_EVENTS,
  court: COURT_EVENTS,
  jianghu: JIANGHU_EVENTS,
  commerce: COMMERCE_EVENTS.filter((e) => e.category === 'commerce'),
  travel: COMMERCE_EVENTS.filter((e) => e.category === 'travel'),
  clan: CLAN_EVENTS,
  underworld: UNDERWORLD_EVENTS,
  chain: CHAIN_EVENTS,
  era: [],
};

export const ALL_EVENTS: EventDefinition[] = [
  ...CHILDHOOD_EVENTS,
  ...YOUTH_EVENTS,
  ...COURT_EVENTS,
  ...JIANGHU_EVENTS,
  ...COMMERCE_EVENTS,
  ...CLAN_EVENTS,
  ...UNDERWORLD_EVENTS,
  ...CHAIN_EVENTS,
];

export const EVENT_MAP: Record<string, EventDefinition> = Object.fromEntries(
  ALL_EVENTS.map((event) => [event.id, event]),
);

export const STORY_CHAIN_IDS: string[] = Array.from(
  new Set(CHAIN_EVENTS.map((e) => e.chainId).filter((id): id is string => Boolean(id))),
);
