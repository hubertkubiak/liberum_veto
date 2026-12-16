import { describe, expect, it } from 'vitest';
import { BENEFITS, ENVOYS, GRANTS, HOUSES, LAWS } from '../src/engine/data';
import { createGame } from '../src/engine/game';
import type { HouseId } from '../src/engine/types';
import raw from '../docs/komponenty.json?raw';

const doc = JSON.parse(raw);
const TAG: Record<string, string | undefined> = { military: 'military', tax: 'tax', constitutional: undefined };

describe('decks match docs/komponenty.json', () => {
  it('has 17 laws (5/6/6) with the printed values and effects', () => {
    expect([1, 2, 3].map((e) => LAWS.filter((l) => l.era === e).length)).toEqual([5, 6, 6]);
    for (const d of doc.laws) {
      const l = LAWS.find((x) => x.code === d.code)!;
      expect({ ...l, chain: l.chain ?? null, requires: l.requires ?? null }).toMatchObject({
        name: d.name,
        era: d.era,
        resistance: d.resistance,
        track: d.track,
        chain: d.chain,
        requires: d.requires,
      });
      expect(l.tag).toBe(TAG[d.type]);
      expect(l.immediate).toEqual(d.immediate);
      expect(l.directive).toEqual(d.directive);
    }
  });

  it('has 30 grants of 12 types', () => {
    expect(GRANTS).toHaveLength(30);
    expect(doc.grants).toHaveLength(12);
    for (const d of doc.grants) {
      const copies = GRANTS.filter((g) => g.name === d.name);
      expect(copies).toHaveLength(d.count);
      const { deputiesFromPool = 0, bannersFromKing = 0, esteem = 0, ...rest } = d.effects;
      expect(copies[0]).toMatchObject({ deputies: deputiesFromPool, banners: bannersFromKing, esteem, ...rest });
    }
  });

  it('has 8 envoys', () => {
    expect(ENVOYS).toHaveLength(8);
    for (const d of doc.envoys) expect(ENVOYS.find((e) => e.name === d.name)).toMatchObject(d.effects);
  });

  it('has 36 benefit cards: 12 patterns x 3', () => {
    expect(BENEFITS).toHaveLength(36);
    expect(new Set(BENEFITS.map((b) => b.id)).size).toBe(36);
    for (const d of doc.benefits) {
      const copies = BENEFITS.filter((b) => b.code === d.code);
      expect(copies).toHaveLength(3);
      for (const c of copies) {
        expect(c).toMatchObject({ faction: d.faction, banners: d.banners, esteem: d.esteem, reserve: d.reserve });
        expect(c.bannersOnly ?? null).toBe(d.bannersOnly);
        expect(c.committableFromHandInRokosz ?? false).toBe(d.committableFromHandInRokosz);
        expect(c.countsAsPlayedWhenCommittedFromHand ?? false).toBe(d.countsAsPlayedWhenCommittedFromHand ?? false);
      }
    }
  });

  it('keeps the houses', () => {
    for (const d of doc.houses) expect(HOUSES[d.id as HouseId]).toMatchObject({ ducats: d.ducats, banners: d.banners });
  });

  it('lays the laws of every era out by number', () => {
    for (const seed of [1, 2, 3]) {
      const s = createGame({ players: 5, human: null, seed });
      expect(s.lawsLeft[1].map((l) => l.code)).toEqual(['I.1', 'I.2', 'I.3', 'I.4', 'I.5']);
      expect(s.lawsLeft[3][0].code).toBe('III.1');
    }
  });
});
