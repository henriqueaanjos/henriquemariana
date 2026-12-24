import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { NextResponse } from "next/server";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : null;
}

function getAutoPosition(
  tables: {
    positionX: number;
    positionY: number;
  }[],
) {
  const columns = [16, 39, 61, 84];
  const rows = [20, 50, 80];
  const candidates = rows.flatMap((y) =>
    columns.map((x) => ({ x, y })),
  );

  const freeCandidate = candidates.find((candidate) =>
    tables.every((table) => {
      const dx = table.positionX - candidate.x;
      const dy = table.positionY - candidate.y;

      return Math.hypot(dx, dy) > 11;
    }),
  );

  if (freeCandidate) {
    return freeCandidate;
  }

  const index = tables.length % candidates.length;
  const base = candidates[index];

  return {
    x: clamp(base.x + ((tables.length % 3) - 1) * 2, 8, 92),
    y: clamp(base.y + (Math.floor(tables.length / 3) % 3 - 1) * 2, 8, 92),
  };
}

export async function POST(request: Request) {
  try {
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Não autorizado." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const number = body.number;

    if (
      typeof number !== "number" ||
      !Number.isInteger(number) ||
      number < 1 ||
      number > 999
    ) {
      return NextResponse.json(
        {
          error:
            "Informe um número de mesa válido (1 a 999).",
        },
        { status: 400 },
      );
    }

    const existing = await db.orm.public.SeatingTable
      .where((table) => table.number.eq(number))
      .first();

    if (existing) {
      return NextResponse.json(
        {
          error:
            "Já existe uma mesa com esse número.",
        },
        { status: 409 },
      );
    }

    const existingTables = await db.orm.public.SeatingTable.all();
    const autoPosition = getAutoPosition([...existingTables]);

    const rawPositionX = parseNumber(body.positionX);
    const rawPositionY = parseNumber(body.positionY);

    const positionX =
      rawPositionX === null
        ? autoPosition.x
        : clamp(rawPositionX, 8, 92);
    const positionY =
      rawPositionY === null
        ? autoPosition.y
        : clamp(rawPositionY, 8, 92);

    const table = await db.orm.public.SeatingTable.create({
      number,
      positionX,
      positionY,
    });

    return NextResponse.json(table, { status: 201 });
  } catch (error) {
    console.error(
      "POST /api/admin/seating/tables error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível criar a mesa.",
      },
      { status: 500 },
    );
  }
}
