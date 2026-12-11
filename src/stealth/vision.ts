import {
  cartToIso,
  directionToScreenAngle,
  type GridPoint,
  type IsoDirection,
} from '../core/isometric.ts';

export interface VisionConeConfig {
  rangeTiles: number;
  halfAngleRad: number;
  isSupervisor: boolean;
}

export interface DetectionResult {
  detected: boolean;
  distanceTiles: number;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Checks line-of-sight between two grid points by stepping along the segment.
 * The observer's own tile and target's tile are never treated as blocking.
 */
export function hasLineOfSight(
  from: GridPoint,
  to: GridPoint,
  blocksVision: (col: number, row: number) => boolean
): boolean {
  const dx = to.col - from.col;
  const dy = to.row - from.row;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return true;

  const steps = Math.max(4, Math.ceil(dist * 6));
  const fromTileCol = Math.round(from.col);
  const fromTileRow = Math.round(from.row);
  const toTileCol = Math.round(to.col);
  const toTileRow = Math.round(to.row);

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sc = Math.round(from.col + dx * t);
    const sr = Math.round(from.row + dy * t);
    if (
      (sc === fromTileCol && sr === fromTileRow) ||
      (sc === toTileCol && sr === toTileRow)
    ) {
      continue;
    }
    if (blocksVision(sc, sr)) {
      return false;
    }
  }
  return true;
}

/**
 * Computes whether `target` is detected inside an NPC's isometric vision cone.
 * Handles Fake-Busy stealth reduction and line-of-sight occlusion.
 */
export function evaluateVisionCone(
  observer: GridPoint,
  observerDir: IsoDirection,
  target: GridPoint,
  config: VisionConeConfig,
  isTargetFakeBusy: boolean,
  blocksVision: (col: number, row: number) => boolean
): DetectionResult {
  const distanceTiles = Math.hypot(target.col - observer.col, target.row - observer.row);

  let effectiveRange = config.rangeTiles;
  if (isTargetFakeBusy) {
    if (config.isSupervisor) {
      // Supervisors overlook Fake-Busy Óscar unless standing right next to him
      effectiveRange = Math.min(1.25, config.rangeTiles * 0.25);
    } else {
      // Tourists have a strongly shrunk detection radius when Óscar looks busy
      effectiveRange = config.rangeTiles * 0.45;
    }
  }

  if (distanceTiles > effectiveRange) {
    return { detected: false, distanceTiles };
  }

  if (distanceTiles < 0.45) {
    return {
      detected: hasLineOfSight(observer, target, blocksVision),
      distanceTiles,
    };
  }

  const obsScreen = cartToIso(observer.col, observer.row);
  const tgtScreen = cartToIso(target.col, target.row);
  const angleToTarget = Math.atan2(tgtScreen.y - obsScreen.y, tgtScreen.x - obsScreen.x);
  const facingAngle = directionToScreenAngle(observerDir);
  const angleDiff = Math.abs(normalizeAngle(angleToTarget - facingAngle));

  if (angleDiff > config.halfAngleRad) {
    return { detected: false, distanceTiles };
  }

  const clearLos = hasLineOfSight(observer, target, blocksVision);
  return { detected: clearLos, distanceTiles };
}
