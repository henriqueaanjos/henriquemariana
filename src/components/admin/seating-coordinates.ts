import type { AdminSeatingTable } from "@/src/services/admin-seating";

export const SEATING_BASE_WORLD = {
  width: 1200,
  height: 760,
} as const;

const SEATING_TABLE_CLEARANCE = 150;

export interface SeatingWorldBounds {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

export function toSeatingWorldPoint(
  positionX: number,
  positionY: number,
) {
  return {
    x: (positionX / 100) * SEATING_BASE_WORLD.width,
    y: (positionY / 100) * SEATING_BASE_WORLD.height,
  };
}

export function toSeatingPosition(
  worldX: number,
  worldY: number,
) {
  return {
    positionX:
      (worldX / SEATING_BASE_WORLD.width) * 100,
    positionY:
      (worldY / SEATING_BASE_WORLD.height) * 100,
  };
}

export function getSeatingWorldBounds(
  tables: Pick<
    AdminSeatingTable,
    "positionX" | "positionY"
  >[],
): SeatingWorldBounds {
  let minX = 0;
  let minY = 0;
  let maxX: number = SEATING_BASE_WORLD.width;
  let maxY: number = SEATING_BASE_WORLD.height;

  for (const table of tables) {
    const point = toSeatingWorldPoint(
      table.positionX,
      table.positionY,
    );

    minX = Math.min(
      minX,
      point.x - SEATING_TABLE_CLEARANCE,
    );
    maxX = Math.max(
      maxX,
      point.x + SEATING_TABLE_CLEARANCE,
    );
    minY = Math.min(
      minY,
      point.y - SEATING_TABLE_CLEARANCE,
    );
    maxY = Math.max(
      maxY,
      point.y + SEATING_TABLE_CLEARANCE,
    );
  }

  return {
    originX: minX,
    originY: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
