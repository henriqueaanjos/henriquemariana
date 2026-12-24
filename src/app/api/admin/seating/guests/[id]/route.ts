import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { Char } from "@prisma/orm-postgres/target/codec-types";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  try {
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Não autorizado." },
        { status: 401 },
      );
    }

    const { id } = await context.params;

    const member = await db.orm.public.FamilyMember
      .where((item) => item.id.eq(id as Char<36>))
      .first();

    if (!member) {
      return NextResponse.json(
        { error: "Convidado não encontrado." },
        { status: 404 },
      );
    }

    if (member.status === "DECLINED") {
      return NextResponse.json(
        {
          error:
            "Convidados que recusaram o convite não podem ser acomodados.",
        },
        { status: 400 },
      );
    }

    const body = await request.json();

    if (body.numMesa === undefined) {
      return NextResponse.json(
        { error: "Informe a mesa do convidado." },
        { status: 400 },
      );
    }

    if (body.numMesa === null) {
      const updated = await db.orm.public.FamilyMember
        .where((item) => item.id.eq(id as Char<36>))
        .update({ NumMesa: null });

      return NextResponse.json(updated, { status: 200 });
    }

    const numMesa = body.numMesa;

    if (
      typeof numMesa !== "number" ||
      !Number.isInteger(numMesa) ||
      numMesa < 1 ||
      numMesa > 999
    ) {
      return NextResponse.json(
        { error: "Mesa inválida." },
        { status: 400 },
      );
    }

    const table = await db.orm.public.SeatingTable
      .where((item) => item.number.eq(numMesa))
      .first();

    if (!table) {
      return NextResponse.json(
        { error: "Mesa não encontrada." },
        { status: 404 },
      );
    }

    if (member.NumMesa === numMesa) {
      return NextResponse.json(member, { status: 200 });
    }

    let settings = await db.orm.public.SeatingSettings
      .orderBy((item) => item.createdAt.asc())
      .first();

    if (!settings) {
      settings = await db.orm.public.SeatingSettings.create({
        maxGuestsPerTable: 10,
      });
    }

    const seatedMembers = await db.orm.public.FamilyMember
      .where((item) => item.NumMesa.eq(numMesa))
      .all();

    const occupied = [...seatedMembers].filter(
      (item) =>
        item.id !== member.id &&
        item.status !== "DECLINED",
    ).length;

    if (occupied >= settings.maxGuestsPerTable) {
      return NextResponse.json(
        {
          error: `A mesa ${numMesa} já está cheia (${occupied}/${settings.maxGuestsPerTable}).`,
        },
        { status: 409 },
      );
    }

    const updated = await db.orm.public.FamilyMember
      .where((item) => item.id.eq(id as Char<36>))
      .update({ NumMesa: numMesa });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error(
      "PATCH /api/admin/seating/guests/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Não foi possível acomodar o convidado.",
      },
      { status: 500 },
    );
  }
}
