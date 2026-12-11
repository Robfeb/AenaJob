import type { GridPoint, IsoDirection } from '../core/isometric.ts';

export type WinConditionMode = 'survive_then_exit' | 'reach_exit';

// -1 = void/tarmac outside the terminal silhouette
export type FloorTileKind = -1 | 0 | 1 | 2 | 3 | 4 | 5;

export type PropKind =
  | 'checkin_a'
  | 'checkin_b'
  | 'stanchion'
  | 'pillar'
  | 'coffee'
  | 'plant'
  | 'kiosk'
  | 'seating'
  | 'cart'
  | 'fids'
  | 'cleaning_cart';

export interface PropPlacement {
  col: number;
  row: number;
  kind: PropKind;
  solid: boolean;
  blocksVision: boolean;
  checkpoint?: 'coffee' | 'desk';
}

export interface NpcSpawnDef {
  id: string;
  archetype: 'tourist' | 'tourist_family' | 'supervisor';
  waypoints: GridPoint[];
  initialDir: IsoDirection;
  speedTilesPerSec: number;
  visionRangeTiles: number;
  visionHalfAngleDeg: number;
  pauseAtWaypointSec: number;
}

export interface MovingCartDef {
  id: string;
  waypoints: GridPoint[];
  speedTilesPerSec: number;
  pauseAtWaypointSec: number;
}

export interface RideableMachineDef {
  col: number;
  row: number;
  batteryMaxSec: number;
}

export interface TerminalLevelDef {
  id: string;
  cols: number;
  rows: number;
  shiftDurationSec: number;
  winMode: WinConditionMode;
  playerStart: GridPoint;
  exitTile: GridPoint;
  floorGrid: FloorTileKind[][];
  props: PropPlacement[];
  npcs: NpcSpawnDef[];
  movingCarts?: MovingCartDef[];
  rideableMachine?: RideableMachineDef;
}

export const PROP_FRAME_MAP: Record<PropKind, number> = {
  checkin_a: 0,
  checkin_b: 1,
  stanchion: 2,
  pillar: 3,
  coffee: 4,
  plant: 5,
  kiosk: 6,
  seating: 7,
  cart: 8,
  fids: 9,
  cleaning_cart: 10,
};
