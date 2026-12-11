import type { FloorTileKind, TerminalLevelDef } from './types.ts';

// TERM-01: Check-In Hall (14 cols x 11 rows)
// Airport curbside entrance bulge on left + stepped check-in bays + exit elevator alcove
const FLOOR_LAYOUT: FloorTileKind[][] = [
  [-1, -1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 4, 4],
  [2, 2, 0, 0, 1, 0, 5, 0, 0, 1, 0, 0, 4, 4],
  [2, 0, 3, 3, 1, 0, 0, 0, 0, 1, 3, 3, 0, -1],
  [0, 0, 3, 3, 1, 0, 0, 5, 0, 1, 3, 3, 0, -1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 5, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 5, 0],
  [0, 0, 0, 0, 1, 0, 3, 3, 0, 1, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 2, 2, 0],
  [-1, 3, 3, 3, 0, 0, 0, 0, 0, 3, 3, 2, 2, -1],
  [-1, 3, 3, 3, 0, 5, 0, 0, 0, 3, 3, 0, -1, -1],
];

export const TERM_01: TerminalLevelDef = {
  id: 'TERM-01',
  cols: 14,
  rows: 11,
  shiftDurationSec: 60,
  winMode: 'survive_then_exit',
  playerStart: { col: 1, row: 2 },
  exitTile: { col: 13, row: 0 },
  floorGrid: FLOOR_LAYOUT,
  props: [
    // Staff Coffee Corner (left vestibule)
    { col: 0, row: 1, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
    { col: 0, row: 3, kind: 'plant', solid: true, blocksVision: false },

    // Check-in Island A & B
    { col: 2, row: 2, kind: 'checkin_a', solid: true, blocksVision: true, checkpoint: 'desk' },
    { col: 3, row: 2, kind: 'checkin_b', solid: true, blocksVision: false },
    { col: 10, row: 2, kind: 'checkin_a', solid: true, blocksVision: true, checkpoint: 'desk' },
    { col: 11, row: 2, kind: 'checkin_b', solid: true, blocksVision: false },

    // Central structural pillars
    { col: 5, row: 3, kind: 'pillar', solid: true, blocksVision: true },
    { col: 8, row: 3, kind: 'pillar', solid: true, blocksVision: true },
    { col: 5, row: 6, kind: 'pillar', solid: true, blocksVision: true },
    { col: 8, row: 6, kind: 'pillar', solid: true, blocksVision: true },

    // Belt stanchions & luggage cart
    { col: 2, row: 5, kind: 'stanchion', solid: true, blocksVision: false },
    { col: 3, row: 5, kind: 'stanchion', solid: true, blocksVision: false },
    { col: 6, row: 5, kind: 'cart', solid: true, blocksVision: true },
    { col: 10, row: 5, kind: 'stanchion', solid: true, blocksVision: false },
    { col: 12, row: 5, kind: 'kiosk', solid: true, blocksVision: true },

    // FIDS & seating & second coffee
    { col: 7, row: 8, kind: 'fids', solid: true, blocksVision: true, checkpoint: 'desk' },
    { col: 1, row: 9, kind: 'seating', solid: true, blocksVision: false },
    { col: 2, row: 9, kind: 'seating', solid: true, blocksVision: false },
    { col: 9, row: 9, kind: 'seating', solid: true, blocksVision: false },
    { col: 10, row: 9, kind: 'seating', solid: true, blocksVision: false },
    { col: 12, row: 9, kind: 'coffee', solid: true, blocksVision: true, checkpoint: 'coffee' },
  ],
  npcs: [
    {
      id: 'tourist-1',
      archetype: 'tourist',
      waypoints: [
        { col: 4, row: 1 },
        { col: 9, row: 1 },
        { col: 9, row: 4 },
        { col: 4, row: 4 },
      ],
      initialDir: 6,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.6,
      visionHalfAngleDeg: 40,
      pauseAtWaypointSec: 0.7,
    },
    {
      id: 'tourist-2',
      archetype: 'tourist_family',
      waypoints: [
        { col: 0, row: 6 },
        { col: 4, row: 6 },
        { col: 4, row: 10 },
        { col: 1, row: 8 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.65,
      visionRangeTiles: 4.5,
      visionHalfAngleDeg: 42,
      pauseAtWaypointSec: 0.8,
    },
    {
      id: 'tourist-3',
      archetype: 'tourist',
      waypoints: [
        { col: 9, row: 6 },
        { col: 13, row: 6 },
        { col: 13, row: 8 },
        { col: 9, row: 8 },
      ],
      initialDir: 7,
      speedTilesPerSec: 1.8,
      visionRangeTiles: 4.5,
      visionHalfAngleDeg: 40,
      pauseAtWaypointSec: 0.65,
    },
    {
      id: 'tourist-4',
      archetype: 'tourist_family',
      waypoints: [
        { col: 5, row: 0 },
        { col: 8, row: 0 },
        { col: 8, row: 2 },
        { col: 5, row: 2 },
      ],
      initialDir: 0,
      speedTilesPerSec: 1.6,
      visionRangeTiles: 4.3,
      visionHalfAngleDeg: 40,
      pauseAtWaypointSec: 0.75,
    },
    {
      id: 'supervisor-1',
      archetype: 'supervisor',
      waypoints: [
        { col: 1, row: 4 },
        { col: 12, row: 4 },
        { col: 12, row: 7 },
        { col: 1, row: 7 },
      ],
      initialDir: 7,
      speedTilesPerSec: 2.55,
      visionRangeTiles: 4.9,
      visionHalfAngleDeg: 38,
      pauseAtWaypointSec: 0.35,
    },
  ],
};
