import type { FloorTileKind, TerminalLevelDef } from './types.ts';

// TERM-03: Boarding Gates B20-B35 Finger-Pier Concourse (16 cols x 13 rows)
// Airport pier silhouette with 3 protruding jetbridge gate bays + south lounge + Rideable Cleaning Machine!
const FLOOR_LAYOUT: FloorTileKind[][] = [
  [2, 2, 0, 0, -1, -1, 0, 3, 3, 0, -1, -1, 0, 0, 4, 4],
  [2, 0, 3, 3, -1, -1, 0, 3, 3, 0, -1, -1, 0, 0, 4, 4],
  [0, 0, 3, 3, -1, -1, 0, 0, 0, 0, -1, -1, 3, 3, 0, 0],
  [0, 0, 0, 0, -1, -1, 0, 0, 0, 0, -1, -1, 3, 3, 0, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0],
  [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [-1, -1, -1, 0, 3, 3, 0, 5, 0, 3, 3, 0, 2, -1, -1, -1],
  [-1, -1, -1, 0, 3, 3, 0, 0, 0, 3, 3, 0, 2, -1, -1, -1],
  [-1, -1, -1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1],
  [-1, -1, -1, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, -1, -1, -1],
  [-1, -1, -1, -1, -1, 0, 0, 0, 0, 0, 0, -1, -1, -1, -1, -1],
];

export const TERM_03: TerminalLevelDef = {
  id: 'TERM-03',
  cols: 16,
  rows: 13,
  shiftDurationSec: 60,
  winMode: 'survive_then_exit',
  playerStart: { col: 1, row: 1 },
  exitTile: { col: 15, row: 0 },
  floorGrid: FLOOR_LAYOUT,
  rideableMachine: {
    col: 1,
    row: 6,
    batteryMaxSec: 16,
  },
  props: [
    // Gate B20, B25, B30 desks & FIDS
    { col: 0, row: 0, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
    { col: 3, row: 0, kind: 'checkin_a', solid: true, blocksVision: true, checkpoint: 'desk' },
    { col: 8, row: 0, kind: 'checkin_a', solid: true, blocksVision: true, checkpoint: 'desk' },
    { col: 12, row: 0, kind: 'fids', solid: true, blocksVision: true },

    // Gate waiting seating rows
    { col: 2, row: 1, kind: 'seating', solid: true, blocksVision: false },
    { col: 7, row: 1, kind: 'seating', solid: true, blocksVision: false },
    { col: 12, row: 2, kind: 'seating', solid: true, blocksVision: false },

    // Central pier pillars
    { col: 4, row: 5, kind: 'pillar', solid: true, blocksVision: true },
    { col: 10, row: 5, kind: 'pillar', solid: true, blocksVision: true },

    // South Gate B35 Lounge seating & snack kiosk & coffee
    { col: 4, row: 8, kind: 'seating', solid: true, blocksVision: false },
    { col: 5, row: 8, kind: 'seating', solid: true, blocksVision: false },
    { col: 9, row: 8, kind: 'seating', solid: true, blocksVision: false },
    { col: 10, row: 8, kind: 'seating', solid: true, blocksVision: false },
    { col: 7, row: 9, kind: 'kiosk', solid: true, blocksVision: true },
    { col: 12, row: 8, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
    { col: 3, row: 11, kind: 'plant', solid: true, blocksVision: false },
  ],
  movingCarts: [
    // Mobile cover cart gliding along main concourse row 5
    {
      id: 'clean-cart-1',
      waypoints: [
        { col: 1, row: 5 },
        { col: 14, row: 5 },
      ],
      speedTilesPerSec: 1.5,
      pauseAtWaypointSec: 0.9,
    },
  ],
  npcs: [
    // 7 delayed passengers across the 3 gate bays and pier concourse
    {
      id: 'gate-t1',
      archetype: 'tourist',
      waypoints: [
        { col: 0, row: 3 },
        { col: 3, row: 3 },
        { col: 3, row: 4 },
        { col: 0, row: 4 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.7,
      visionHalfAngleDeg: 46,
      pauseAtWaypointSec: 0.5,
    },
    {
      id: 'gate-t2',
      archetype: 'tourist_family',
      waypoints: [
        { col: 6, row: 2 },
        { col: 9, row: 2 },
        { col: 9, row: 4 },
        { col: 6, row: 4 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.75,
      visionRangeTiles: 4.7,
      visionHalfAngleDeg: 46,
      pauseAtWaypointSec: 0.5,
    },
    {
      id: 'gate-t3',
      archetype: 'tourist',
      waypoints: [
        { col: 12, row: 3 },
        { col: 15, row: 3 },
        { col: 15, row: 6 },
        { col: 12, row: 6 },
      ],
      initialDir: 0,
      speedTilesPerSec: 1.85,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 46,
      pauseAtWaypointSec: 0.5,
    },
    {
      id: 'gate-t4',
      archetype: 'tourist_family',
      waypoints: [
        { col: 2, row: 6 },
        { col: 8, row: 6 },
        { col: 8, row: 4 },
        { col: 2, row: 4 },
      ],
      initialDir: 6,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.8,
      visionHalfAngleDeg: 48,
      pauseAtWaypointSec: 0.55,
    },
    {
      id: 'gate-t5',
      archetype: 'tourist',
      waypoints: [
        { col: 9, row: 6 },
        { col: 14, row: 6 },
        { col: 14, row: 7 },
        { col: 9, row: 7 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 46,
      pauseAtWaypointSec: 0.55,
    },
    {
      id: 'gate-t6',
      archetype: 'tourist',
      waypoints: [
        { col: 3, row: 10 },
        { col: 11, row: 10 },
        { col: 11, row: 11 },
        { col: 4, row: 11 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 46,
      pauseAtWaypointSec: 0.6,
    },
    {
      id: 'gate-t7',
      archetype: 'tourist_family',
      waypoints: [
        { col: 5, row: 12 },
        { col: 10, row: 12 },
        { col: 10, row: 10 },
        { col: 5, row: 10 },
      ],
      initialDir: 4,
      speedTilesPerSec: 1.75,
      visionRangeTiles: 4.5,
      visionHalfAngleDeg: 45,
      pauseAtWaypointSec: 0.6,
    },
    // Fast Gate Floor Supervisor
    {
      id: 'gate-sup-1',
      archetype: 'supervisor',
      waypoints: [
        { col: 0, row: 4 },
        { col: 15, row: 4 },
        { col: 15, row: 7 },
        { col: 0, row: 7 },
      ],
      initialDir: 7,
      speedTilesPerSec: 2.75,
      visionRangeTiles: 5.2,
      visionHalfAngleDeg: 38,
      pauseAtWaypointSec: 0.25,
    },
  ],
};
