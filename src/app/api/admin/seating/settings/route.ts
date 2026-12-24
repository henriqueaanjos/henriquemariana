import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { NextResponse } from "next/server";

export async function PATCH(request: Request) {
  try {
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Não autorizado." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const maxGuestsPerTable = body.maxGuestsPerTable;

    if (
      typeof maxGuestsPerTable !== "number" ||
      !Number.isInteger(maxGuestsPerTable) ||
      maxGuestsPerTable < 1 ||
      maxGuestsPerTable > 200
    ) {
      return NextResponse.json(
        {
          error:
            "A capacidade deve ser um número inteiro entre 1 e 200.",
        },
        { status: 400 },
      );
    }

    const existing = await db.orm.public.SeatingSettings
      .orderBy((item) => item.createdAt.asc())
      .first();

    const settings = existing
      ? await db.orm.public.SeatingSettings
          .where((item) => item.id.eq(existing.id))
          .update({ maxGuestsPerTable })
      : await db.orm.public.SeatingSettings.create({
          maxGuestsPerTable,
        });

    return NextResponse.json(settings, { status: 200 });
  } catch (error) {
    console.error(
      "PATCH /api/admin/seating/settings error:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Não foi possível atualizar a capacidade das mesas.",
      },
      { status: 500 },
    );
  }
}
