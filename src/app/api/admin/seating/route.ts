import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Não autorizado." },
        { status: 401 },
      );
    }

    let settings = await db.orm.public.SeatingSettings
      .orderBy((item) => item.createdAt.asc())
      .first();

    if (!settings) {
      settings = await db.orm.public.SeatingSettings.create({
        maxGuestsPerTable: 10,
      });
    }

    const [tables, members, families] = await Promise.all([
      db.orm.public.SeatingTable
        .orderBy((table) => table.number.asc())
        .all(),
      db.orm.public.FamilyMember
        .orderBy((member) => member.name.asc())
        .all(),
      db.orm.public.Family.all(),
    ]);

    const familyNames = new Map(
      [...families].map((family) => [family.id, family.name]),
    );

    const guests = [...members]
      .filter(
        (member) =>
          member.status === "CONFIRMED" ||
          member.status === "PENDING",
      )
      .map((member) => ({
        id: member.id,
        name: member.name,
        familyId: member.familyId,
        familyName:
          familyNames.get(member.familyId) ?? "Família",
        status:
          member.status === "CONFIRMED"
            ? ("confirmed" as const)
            : ("pending" as const),
        ageGroup: member.ageGroup,
        numMesa: member.NumMesa ?? null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    return NextResponse.json(
      {
        tables: [...tables],
        settings: {
          id: settings.id,
          maxGuestsPerTable: settings.maxGuestsPerTable,
          createdAt: settings.createdAt,
          updatedAt: settings.updatedAt,
        },
        guests,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/seating error:", error);

    return NextResponse.json(
      {
        error:
          "Não foi possível carregar o mapa de mesas.",
      },
      { status: 500 },
    );
  }
}
