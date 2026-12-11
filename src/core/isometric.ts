export const ISO_TILE_WIDTH = 64;
export const ISO_TILE_HEIGHT = 32;

export interface GridPoint {
  col: number;
  row: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Projects isometric grid coordinates (col, row) to 2D screen coordinates.
 * Fractional col/row values are supported for smooth character movement.
 */
export function cartToIso(
  col: number,
  row: number,
  originX = 0,
  originY = 0,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT
): ScreenPoint {
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;
  return {
    x: originX + (col - row) * halfW,
    y: originY + (col + row) * halfH,
  };
}

/**
 * Inverse-projects 2D screen coordinates back to isometric grid coordinates.
 */
export function isoToCart(
  screenX: number,
  screenY: number,
  originX = 0,
  originY = 0,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT
): GridPoint {
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;
  const dx = screenX - originX;
  const dy = screenY - originY;
  const col = (dx / halfW + dy / halfH) / 2;
  const row = (dy / halfH - dx / halfW) / 2;
  return { col, row };
}

/**
 * Converts continuous screen/grid coordinates to integer tile coordinates.
 */
export function screenToTile(
  screenX: number,
  screenY: number,
  originX = 0,
  originY = 0,
  tileWidth = ISO_TILE_WIDTH,
  tileHeight = ISO_TILE_HEIGHT
): GridPoint {
  const p = isoToCart(screenX, screenY, originX, originY, tileWidth, tileHeight);
  return {
    col: Math.floor(p.col + 0.5),
    row: Math.floor(p.row + 0.5),
  };
}

/**
 * 8-directional indices matching character spritesheet rows:
 * 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
 */
export type IsoDirection = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * Computes the closest 8-way screen direction from a grid delta (dCol, dRow).
 */
export function gridDeltaToDirection(dCol: number, dRow: number): IsoDirection {
  const isoDx = dCol - dRow;
  const isoDy = (dCol + dRow) * 0.5;
  if (Math.abs(isoDx) < 1e-5 && Math.abs(isoDy) < 1e-5) return 0;

  // Screen angle where 0 rad = East (+X), PI/2 = South (+Y)
  const angle = Math.atan2(isoDy, isoDx);
  const octant = Math.round(angle / (Math.PI / 4));
  // octant: 0=E(6), 1=SE(7), 2=S(0), 3=SW(1), 4/-4=W(2), -3=NW(3), -2=N(4), -1=NE(5)
  const map: Record<number, IsoDirection> = {
    0: 6,
    1: 7,
    2: 0,
    3: 1,
    4: 2,
    [-4]: 2,
    [-3]: 3,
    [-2]: 4,
    [-1]: 5,
  };
  return map[octant] ?? 0;
}

/**
 * Converts an IsoDirection (0..7) into a unit screen-space angle in radians.
 */
export function directionToScreenAngle(dir: IsoDirection): number {
  const angles: Record<IsoDirection, number> = {
    0: Math.PI / 2,       // S
    1: (3 * Math.PI) / 4, // SW
    2: Math.PI,           // W
    3: (-3 * Math.PI) / 4,// NW
    4: -Math.PI / 2,      // N
    5: -Math.PI / 4,      // NE
    6: 0,                 // E
    7: Math.PI / 4,       // SE
  };
  return angles[dir];
}

/**
 * Converts a grid delta (dCol, dRow) to an IsoDirection or grid facing vector.
 */
export function directionToGridVector(dir: IsoDirection): GridPoint {
  // Inverse of cartToIso: screen +X => (+col, -row), screen +Y => (+col, +row)
  const vectors: Record<IsoDirection, GridPoint> = {
    0: { col: 1, row: 1 },   // S
    1: { col: 0, row: 1 },   // SW
    2: { col: -1, row: 1 },  // W
    3: { col: -1, row: 0 },  // NW
    4: { col: -1, row: -1 }, // N
    5: { col: 0, row: -1 },  // NE
    6: { col: 1, row: -1 },  // E
    7: { col: 1, row: 0 },   // SE
  };
  return vectors[dir];
}

/**
 * Depth value for Y-sorting in isometric space.
 */
export function computeIsoDepth(screenY: number, layerBias = 0): number {
  return screenY + layerBias;
}
