import { describe, expect, it } from 'vite-plus/test';
import { legacyWallPosition } from './desk-placement';
import {
  cartItems,
  emptySetup,
  formatRent,
  removeSetupItem,
  restoreSetup,
  serializeSetup,
  weeklyTotal,
  type StudioSetup,
} from './studio-setup';

const fullSetup = {
  desk: { id: 'oak-sit-stand', t: 0.64 },
  furniture: {
    chair: { id: 'mesh-chair', x: 0.27, y: 0.94 },
    monitor: { id: 'curved-monitor', x: 0.38, y: 0.5 },
    lamp: { id: 'desk-lamp', x: 0.98, y: 0.57 },
  },
} as const satisfies StudioSetup;

describe('studio rental cart', () => {
  it('counts every placed item once and multiplies each rate and the total by four for a month', () => {
    const items = cartItems(fullSetup);
    expect(items.map(({ id }) => id)).toEqual([
      'oak-sit-stand',
      'mesh-chair',
      'curved-monitor',
      'desk-lamp',
    ]);
    expect(items.map(({ weeklyCents }) => formatRent(weeklyCents))).toEqual([
      '$34',
      '$12',
      '$18',
      '$4',
    ]);
    expect(items.map(({ weeklyCents }) => formatRent(weeklyCents, 'month'))).toEqual([
      '$136',
      '$48',
      '$72',
      '$16',
    ]);
    expect(formatRent(weeklyTotal(items))).toBe('$68');
    expect(formatRent(weeklyTotal(items), 'month')).toBe('$272');
  });

  it('prices replacements in place of the previous models and restores the same selections', () => {
    const replacement = {
      desk: { ...fullSetup.desk, id: 'chalk-sit-stand' },
      furniture: {
        ...fullSetup.furniture,
        chair: { ...fullSetup.furniture.chair, id: 'upholstered-chair' },
      },
    } as const;
    const restored = restoreSetup(serializeSetup(replacement));
    expect(restored).toEqual(replacement);
    const items = cartItems(restored);
    expect(items).toHaveLength(4);
    expect(formatRent(weeklyTotal(items))).toBe('$57');
    expect(formatRent(weeklyTotal(items), 'month')).toBe('$228');
  });

  it('removes only the selected category, or the desk and its tabletop accessories together', () => {
    const withoutLamp = removeSetupItem(fullSetup, 'lamp');
    expect(withoutLamp.furniture.monitor).toEqual(fullSetup.furniture.monitor);
    expect(weeklyTotal(cartItems(withoutLamp))).toBe(6400);
    const chairOnly = removeSetupItem(fullSetup, 'desk');
    expect(restoreSetup(serializeSetup(chairOnly))).toEqual(chairOnly);
    expect(chairOnly).toEqual({ desk: null, furniture: { chair: fullSetup.furniture.chair } });
    expect(weeklyTotal(cartItems(chairOnly))).toBe(1200);
    expect(formatRent(weeklyTotal(cartItems(chairOnly)), 'month')).toBe('$48');
    expect(serializeSetup(removeSetupItem(chairOnly, 'chair'))).toBeNull();
    expect(cartItems(fullSetup)).toHaveLength(4);
  });

  it('supports legacy desk-only saves and filters unavailable desks and orphaned tabletop items', () => {
    const legacy = restoreSetup(JSON.stringify({ id: 'chalk-sit-stand', x: 0.55 }));
    expect(legacy.desk).toEqual({ id: 'chalk-sit-stand', t: legacyWallPosition(0.55) });
    expect(weeklyTotal(cartItems(legacy))).toBe(1900);
    const unavailable = restoreSetup(
      JSON.stringify({
        id: 'walnut-corner',
        t: 0.5,
        furniture: fullSetup.furniture,
      }),
    );
    expect(cartItems(unavailable).map(({ id }) => id)).toEqual(['mesh-chair']);
    expect(restoreSetup('{invalid')).toEqual(emptySetup);
    expect(weeklyTotal(cartItems(emptySetup))).toBe(0);
  });
});
