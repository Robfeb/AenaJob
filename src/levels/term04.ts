import type { FloorTileKind, TerminalLevelDef } from './types.ts';

// TERM-04: VIP Lounge & Control Skybridge (16 cols x 12 rows)
// H-shaped Twin-Wing Airport Terminal: Left VIP Lounge + Right Control Wing connected by two narrow skybridges
const FLOOR_LAYOUT: FloorTileKind[][] = [
  [3, 3, 3, 3, 1, -1, -1, -1, -1, -1, -1, 1, 0, 0, 4, 4],
  [3, 2, 2, 3, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 4, 4],
  [3, 2, 2, 3, 1, 5, 5, 5, 5, 5, 5, 1, 0, 5, 0, 0],
  [3, 3, 3, 3, 1, -1, -1, -1, -1, -1, -1, 1, 5, 0, 0, 5],
  [1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1, 1],
  [3, 5, 5, 3, 1, 5, 0, 0, 0, 0, 5, 1, 5, 0, 0, 5],
  [3, 5, 5, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [3, 3, 3, 3, 1, 5, 0, 0, 0, 0, 5, 1, 0, 5, 5, 0],
  [1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, 1, 0, 5, 5, 0],
  [0, 5, 0, 0, 1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1, 1],
  [0, 0, 0, 0, 1, -1, -1, -1, -1, -1, -1, 1, 2, 2, 0, 0],
  [0, 0, 0, 0, -1, -1, -1, -1, -1, -1, -1, -1, 2, 2, 0, 0],
];

export const TERM_04: TerminalLevelDef = {
  id: 'TERM-04',
  cols: 16,
  rows: 12,
  shiftDurationSec: 60,
  winMode: 'reach_exit',
  playerStart: { col: 1, row: 10 },
  exitTile: { col: 15, row: 0 },
  floorGrid: FLOOR_LAYOUT,
  props: [
    // Left VIP Lounge Wing
    { col: 1, row: 1, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
    { col: 0, row: 0, kind: 'plant', solid: true, blocksVision: false },
    { col: 2, row: 1, kind: 'seating', solid: true, blocksVision: false },
    { col: 1, row: 5, kind: 'seating', solid: true, blocksVision: false },
    { col: 2, row: 5, kind: 'seating', solid: true, blocksVision: false },
    { col: 0, row: 7, kind: 'plant', solid: true, blocksVision: false },
    { col: 3, row: 8, kind: 'stanchion', solid: true, blocksVision: false },

    // Upper & Lower Skybridge Tactical Cover Pillars
    { col: 7, row: 2, kind: 'pillar', solid: true, blocksVision: true },
    { col: 9, row: 2, kind: 'fids', solid: true, blocksVision: true },
    { col: 6, row: 5, kind: 'pillar', solid: true, blocksVision: true },
    { col: 9, row: 5, kind: 'kiosk', solid: true, blocksVision: true },
    { col: 7, row: 7, kind: 'pillar', solid: true, blocksVision: true },

    // Right Control Wing
    { col: 12, row: 1, kind: 'fids', solid: true, blocksVision: true },
    { col: 13, row: 3, kind: 'pillar', solid: true, blocksVision: true },
    { col: 13, row: 7, kind: 'kiosk', solid: true, blocksVision: true },
    { col: 13, row: 10, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
    { col: 15, row: 11, kind: 'plant', solid: true, blocksVision: false },
  ],
  npcs: [
    // Synchronized Supervisor A (upper skybridge + right wing)
    {
      id: 'vip-sup-1',
      archetype: 'supervisor',
      waypoints: [
        { col: 4, row: 1 },
        { col: 11, row: 1 },
        { col: 11, row: 6 },
        { col: 4, row: 6 },
      ],
      initialDir: 6,
      speedTilesPerSec: 2.8,
      visionRangeTiles: 5.5,
      visionHalfAngleDeg: 40,
      pauseAtWaypointSec: 0.25,
    },
    // Synchronized Supervisor B (counter-phase lower skybridge + right wing)
    {
      id: 'vip-sup-2',
      archetype: 'supervisor',
      waypoints: [
        { col: 11, row: 9 },
        { col: 15, row: 9 },
        { col: 15, row: 4 },
        { col: 11, row: 4 },
      ],
      initialDir: 4,
      speedTilesPerSec: 2.8,
      visionRangeTiles: 5.5,
      visionHalfAngleDeg: 40,
      pauseAtWaypointSec: 0.25,
    },
    // VIP Lounge Tourists
    {
      id: 'vip-t1',
      archetype: 'tourist',
      waypoints: [
        { col: 0, row: 4 },
        { col: 4, row: 4 },
        { col: 4, row: 8 },
        { col: 0, row: 8 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.9,
      visionRangeTiles: 4.8,
      visionHalfAngleDeg: 44,
      pauseAtWaypointSec: 0.45,
    },
    {
      id: 'vip-t2',
      archetype: 'tourist_family',
      waypoints: [
        { col: 5, row: 6 },
        { col: 10, row: 6 },
        { col: 10, row: 7 },
        { col: 5, row: 7 },
      ],
      initialDir: 6,
      speedTilesPerSec: 1.85,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 44,
      pauseAtWaypointSec: 0.5,
    },
    {
      id: 'vip-t3',
      archetype: 'tourist',
      waypoints: [
        { col: 12, row: 2 },
        { col: 15, row: 2 },
        { col: 15, row: 4 },
        { col: 12, row: 4 },
      ],
      initialDir: 0,
      speedTilesPerSec: 1.85,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 44,
      pauseAtWaypointSec: 0.45,
    },
    {
      id: 'vip-t4',
      archetype: 'tourist_family',
      waypoints: [
        { col: 0, row: 2 },
        { col: 3, row: 2 },
        { col: 3, row: 0 },
        { col: 0, row: 3 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.75,
      visionRangeTiles: 4.5,
      visionHalfAngleDeg: 42,
      pauseAtWaypointSec: 0.5,
    },
  ],
};
