import { describe, expect, it } from 'vitest';
import { BGM_TRACKS, computeBgmTier, getTrackForLevel } from '../src/audio/synth8bit.ts';
import { findIsoPath } from '../src/core/pathfinding.ts';
import { getLevelById, getNextLevelId, LEVELS } from '../src/levels/index.ts';

describe('all terminal levels (TERM-01 to TERM-04)', () => {
  it('registers all 4 levels with 60s shifts and distinct airport silhouettes', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['TERM-01', 'TERM-02', 'TERM-03', 'TERM-04']);
    expect(getNextLevelId('TERM-01')).toBe('TERM-02');
    expect(getNextLevelId('TERM-02')).toBe('TERM-03');
    expect(getNextLevelId('TERM-03')).toBe('TERM-04');
    expect(getNextLevelId('TERM-04')).toBeNull();
    expect(getLevelById('TERM-03').rideableMachine).toBeDefined();

    const voidCounts = LEVELS.map(
      (l) => l.floorGrid.flat().filter((cell) => cell === -1).length
    );
    for (const count of voidCounts) {
      expect(count).toBeGreaterThan(0);
    }
    expect(new Set(voidCounts).size).toBe(4);
  });

  for (const level of LEVELS) {
    it(`${level.id} has 60s timer, valid floor shape, walkable paths, and valid waypoints`, () => {
      expect(level.shiftDurationSec).toBe(60);
      expect(level.floorGrid.length).toBe(level.rows);
      for (const row of level.floorGrid) {
        expect(row.length).toBe(level.cols);
      }

      const solid = new Set(
        level.props.filter((p) => p.solid).map((p) => `${p.col},${p.row}`)
      );
      const isWalkable = (c: number, r: number) =>
        c >= 0 &&
        r >= 0 &&
        c < level.cols &&
        r < level.rows &&
        level.floorGrid[r][c] !== -1 &&
        !solid.has(`${c},${r}`);

      expect(isWalkable(level.playerStart.col, level.playerStart.row)).toBe(true);
      expect(isWalkable(level.exitTile.col, level.exitTile.row)).toBe(true);

      if (level.rideableMachine) {
        expect(isWalkable(level.rideableMachine.col, level.rideableMachine.row)).toBe(true);
        expect(level.rideableMachine.batteryMaxSec).toBeGreaterThan(0);
      }

      const pathToExit = findIsoPath(
        { cols: level.cols, rows: level.rows, isWalkable },
        level.playerStart,
        level.exitTile
      );
      expect(pathToExit.length).toBeGreaterThan(0);

      for (const prop of level.props) {
        expect(level.floorGrid[prop.row][prop.col]).not.toBe(-1);
      }

      for (const npc of level.npcs) {
        expect(npc.waypoints.length).toBeGreaterThanOrEqual(2);
        for (const wp of npc.waypoints) {
          expect(isWalkable(wp.col, wp.row)).toBe(true);
        }
      }

      for (const cart of level.movingCarts ?? []) {
        expect(cart.waypoints.length).toBeGreaterThanOrEqual(2);
        for (const wp of cart.waypoints) {
          expect(isWalkable(wp.col, wp.row)).toBe(true);
        }
      }
    });
  }
});

describe('8-bit Mike Oldfield BGM tracks & urgency tempo tiers', () => {
  it('assigns distinct Mike Oldfield classics to menu and each terminal stage', () => {
    expect(BGM_TRACKS.menu.title).toContain('Tubular Bells');
    expect(getTrackForLevel('TERM-01').title).toContain('Moonlight Shadow');
    expect(getTrackForLevel('TERM-02').title).toContain('To France');
    expect(getTrackForLevel('TERM-03').title).toContain('Ommadawn');
    expect(getTrackForLevel('TERM-04').title).toContain('Shadow on the Wall');

    for (const track of Object.values(BGM_TRACKS)) {
      expect(track.lead.length).toBeGreaterThan(16);
      expect(track.bass.length).toBeGreaterThan(16);
      expect(track.lead.some((n) => n !== null)).toBe(true);
      expect(track.bass.some((n) => n !== null)).toBe(true);
    }
  });

  it('escalates from calm -> tense -> hurry -> panic as time runs out', () => {
    expect(computeBgmTier(45, false)).toBe('calm');
    expect(computeBgmTier(45, true)).toBe('tense');
    expect(computeBgmTier(15, false)).toBe('hurry');
    expect(computeBgmTier(10, true)).toBe('hurry');
    expect(computeBgmTier(7, false)).toBe('panic');
    expect(computeBgmTier(3.2, true)).toBe('panic');
  });
});
