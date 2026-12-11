import { describe, expect, it } from 'vitest';
import { findIsoPath } from '../src/core/pathfinding.ts';
import { TERM_01 } from '../src/levels/term01.ts';

describe('TERM-01 data integrity', () => {
  it('matches grid dimensions and 60s shift duration', () => {
    expect(TERM_01.shiftDurationSec).toBe(60);
    expect(TERM_01.floorGrid.length).toBe(TERM_01.rows);
    for (const row of TERM_01.floorGrid) {
      expect(row.length).toBe(TERM_01.cols);
    }
  });

  it('has a walkable path from player start to the exit elevator', () => {
    const solid = new Set(
      TERM_01.props.filter((p) => p.solid).map((p) => `${p.col},${p.row}`)
    );
    const isWalkable = (c: number, r: number) =>
      c >= 0 &&
      r >= 0 &&
      c < TERM_01.cols &&
      r < TERM_01.rows &&
      TERM_01.floorGrid[r][c] !== -1 &&
      !solid.has(`${c},${r}`);

    expect(isWalkable(TERM_01.playerStart.col, TERM_01.playerStart.row)).toBe(true);
    expect(isWalkable(TERM_01.exitTile.col, TERM_01.exitTile.row)).toBe(true);

    const path = findIsoPath(
      { cols: TERM_01.cols, rows: TERM_01.rows, isWalkable },
      TERM_01.playerStart,
      TERM_01.exitTile
    );
    expect(path.length).toBeGreaterThan(0);

    for (const npc of TERM_01.npcs) {
      for (const wp of npc.waypoints) {
        expect(isWalkable(wp.col, wp.row)).toBe(true);
      }
    }
  });
});
