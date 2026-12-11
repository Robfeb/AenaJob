import { describe, expect, it } from 'vitest';
import {
  cartToIso,
  computeIsoDepth,
  gridDeltaToDirection,
  isoToCart,
  screenToTile,
} from '../src/core/isometric.ts';

describe('isometric math', () => {
  it('round-trips cartToIso and isoToCart accurately', () => {
    const originX = 480;
    const originY = 148;
    const points = [
      { col: 0, row: 0 },
      { col: 5, row: 3 },
      { col: 13, row: 11 },
      { col: 2.5, row: 7.25 },
    ];

    for (const p of points) {
      const screen = cartToIso(p.col, p.row, originX, originY);
      const back = isoToCart(screen.x, screen.y, originX, originY);
      expect(back.col).toBeCloseTo(p.col, 6);
      expect(back.row).toBeCloseTo(p.row, 6);
    }
  });

  it('snaps screen clicks back to integer tile coordinates via screenToTile', () => {
    const originX = 480;
    const originY = 148;
    const center = cartToIso(6, 4, originX, originY);
    expect(screenToTile(center.x + 6, center.y - 4, originX, originY)).toEqual({
      col: 6,
      row: 4,
    });
  });

  it('maps grid deltas to all 8 isometric screen directions', () => {
    expect(gridDeltaToDirection(1, 1)).toBe(0);   // S
    expect(gridDeltaToDirection(0, 1)).toBe(1);   // SW
    expect(gridDeltaToDirection(-1, 1)).toBe(2);  // W
    expect(gridDeltaToDirection(-1, 0)).toBe(3);  // NW
    expect(gridDeltaToDirection(-1, -1)).toBe(4); // N
    expect(gridDeltaToDirection(0, -1)).toBe(5);  // NE
    expect(gridDeltaToDirection(1, -1)).toBe(6);  // E
    expect(gridDeltaToDirection(1, 0)).toBe(7);   // SE
  });

  it('orders Y-sorting depth monotonically with screen Y', () => {
    expect(computeIsoDepth(200)).toBeLessThan(computeIsoDepth(220));
    expect(computeIsoDepth(200, 2)).toBeLessThan(computeIsoDepth(200, 4));
  });
});
