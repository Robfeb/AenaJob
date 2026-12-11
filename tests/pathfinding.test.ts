import { describe, expect, it } from 'vitest';
import { findIsoPath } from '../src/core/pathfinding.ts';

describe('A* isometric pathfinding', () => {
  it('finds a path around solid obstacles', () => {
    const blocked = new Set(['2,0', '2,1', '2,2']);
    const grid = {
      cols: 5,
      rows: 5,
      isWalkable: (c: number, r: number) => !blocked.has(`${c},${r}`),
    };

    const path = findIsoPath(grid, { col: 0, row: 1 }, { col: 4, row: 1 });
    expect(path.length).toBeGreaterThan(0);
    expect(path[path.length - 1]).toEqual({ col: 4, row: 1 });
    for (const step of path) {
      expect(blocked.has(`${step.col},${step.row}`)).toBe(false);
    }
  });

  it('prevents diagonal corner cutting across solid blocks', () => {
    const blocked = new Set(['1,0', '0,1']);
    const grid = {
      cols: 3,
      rows: 3,
      isWalkable: (c: number, r: number) => !blocked.has(`${c},${r}`),
    };

    // Diagonal from (0,0) to (1,1) is blocked because (1,0) and (0,1) are both solid
    const path = findIsoPath(grid, { col: 0, row: 0 }, { col: 1, row: 1 });
    expect(path).toEqual([]);
  });

  it('returns empty array when target is unreachable or non-walkable', () => {
    const grid = {
      cols: 4,
      rows: 4,
      isWalkable: (c: number, r: number) => !(c === 3 && r === 3),
    };

    expect(findIsoPath(grid, { col: 0, row: 0 }, { col: 3, row: 3 })).toEqual([]);
    expect(findIsoPath(grid, { col: 1, row: 1 }, { col: 1, row: 1 })).toEqual([]);
  });
});
