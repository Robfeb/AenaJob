import type { GridPoint } from './isometric.ts';

export interface PathfindingGrid {
  cols: number;
  rows: number;
  isWalkable: (col: number, row: number) => boolean;
}

interface NodeRecord {
  col: number;
  row: number;
  g: number;
  f: number;
  parentKey: string | null;
}

const DIRS_8: ReadonlyArray<{ dc: number; dr: number; cost: number }> = [
  { dc: 1, dr: 0, cost: 1 },
  { dc: -1, dr: 0, cost: 1 },
  { dc: 0, dr: 1, cost: 1 },
  { dc: 0, dr: -1, cost: 1 },
  { dc: 1, dr: 1, cost: Math.SQRT2 },
  { dc: 1, dr: -1, cost: Math.SQRT2 },
  { dc: -1, dr: 1, cost: Math.SQRT2 },
  { dc: -1, dr: -1, cost: Math.SQRT2 },
];

function keyOf(col: number, row: number): string {
  return `${col},${row}`;
}

function octileHeuristic(aCol: number, aRow: number, bCol: number, bRow: number): number {
  const dx = Math.abs(aCol - bCol);
  const dy = Math.abs(aRow - bRow);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

/**
 * 8-way A* grid pathfinder with corner-cutting prevention on diagonal moves.
 * Returns an array of tiles from the step after `start` to `goal` (inclusive),
 * or an empty array if unreachable or already at `goal`.
 */
export function findIsoPath(
  grid: PathfindingGrid,
  start: GridPoint,
  goal: GridPoint
): GridPoint[] {
  const sCol = Math.round(start.col);
  const sRow = Math.round(start.row);
  const gCol = Math.round(goal.col);
  const gRow = Math.round(goal.row);

  if (sCol === gCol && sRow === gRow) return [];
  if (
    gCol < 0 ||
    gRow < 0 ||
    gCol >= grid.cols ||
    gRow >= grid.rows ||
    !grid.isWalkable(gCol, gRow)
  ) {
    return [];
  }

  const startKey = keyOf(sCol, sRow);
  const goalKey = keyOf(gCol, gRow);

  const open = new Map<string, NodeRecord>();
  const closed = new Map<string, NodeRecord>();

  open.set(startKey, {
    col: sCol,
    row: sRow,
    g: 0,
    f: octileHeuristic(sCol, sRow, gCol, gRow),
    parentKey: null,
  });

  while (open.size > 0) {
    let bestKey: string | null = null;
    let bestNode: NodeRecord | null = null;
    for (const [k, node] of open) {
      if (!bestNode || node.f < bestNode.f) {
        bestKey = k;
        bestNode = node;
      }
    }

    if (!bestNode || !bestKey) break;
    open.delete(bestKey);
    closed.set(bestKey, bestNode);

    if (bestKey === goalKey) {
      const path: GridPoint[] = [];
      let curr: NodeRecord | undefined = bestNode;
      while (curr && curr.parentKey !== null) {
        path.push({ col: curr.col, row: curr.row });
        curr = closed.get(curr.parentKey);
      }
      path.reverse();
      return path;
    }

    for (const dir of DIRS_8) {
      const nc = bestNode.col + dir.dc;
      const nr = bestNode.row + dir.dr;
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
      if (!grid.isWalkable(nc, nr)) continue;

      // Prevent diagonal corner cutting across solid obstacles
      if (dir.dc !== 0 && dir.dr !== 0) {
        if (
          !grid.isWalkable(bestNode.col + dir.dc, bestNode.row) ||
          !grid.isWalkable(bestNode.col, bestNode.row + dir.dr)
        ) {
          continue;
        }
      }

      const nKey = keyOf(nc, nr);
      if (closed.has(nKey)) continue;

      const tentativeG = bestNode.g + dir.cost;
      const existing = open.get(nKey);
      if (!existing || tentativeG < existing.g) {
        open.set(nKey, {
          col: nc,
          row: nr,
          g: tentativeG,
          f: tentativeG + octileHeuristic(nc, nr, gCol, gRow),
          parentKey: bestKey,
        });
      }
    }
  }

  return [];
}
