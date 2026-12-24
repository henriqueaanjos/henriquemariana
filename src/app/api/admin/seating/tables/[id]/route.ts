import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { Char } from "@prisma/orm-postgres/target/codec-types";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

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

    const table = await db.orm.public.SeatingTable
      .where((item) => item.id.eq(id as Char<36>))
      .first();

    if (!table) {
      return NextResponse.json(
        { error: "Mesa não encontrada." },
        { status: 404 },
      );
    }

    const body = await request.json();

    const data: {
      number?: number;
      positionX?: number;
      positionY?: number;
    } = {};

    if (body.number !== undefined) {
      if (
        typeof body.number !== "number" ||
        !Number.isInteger(body.number) ||
        body.number < 1 ||
        body.number > 999
      ) {
        return NextResponse.json(
          {
            error:
              "Informe um número de mesa válido (1 a 999).",
          },
          { status: 400 },
        );
      }

      if (body.number !== table.number) {
        const conflicting = await db.orm.public
          .SeatingTable.where((item) =>
            item.number.eq(body.number),
          )
          .first();

        if (conflicting && conflicting.id !== table.id) {
          return NextResponse.json(
            {
              error:
                "Já existe uma mesa com esse número.",
            },
            { status: 409 },
          );
        }
      }

      data.number = body.number;
    }

    if (body.positionX !== undefined) {
      if (
        typeof body.positionX !== "number" ||
        !Number.isFinite(body.positionX)
      ) {
        return NextResponse.json(
          { error: "Posição horizontal inválida." },
          { status: 400 },
        );
      }

      data.positionX = clamp(body.positionX, 8, 92);
    }

    if (body.positionY !== undefined) {
      if (
        typeof body.positionY !== "number" ||
        !Number.isFinite(body.positionY)
      ) {
        return NextResponse.json(
          { error: "Posição vertical inválida." },
          { status: 400 },
        );
      }

      data.positionY = clamp(body.positionY, 8, 92);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Nenhum campo para atualizar." },
        { status: 400 },
      );
    }

    if (
      data.number !== undefined &&
      data.number !== table.number
    ) {
      const newNumber = data.number;

      const updated = await db.transaction(async (tx) => {
        const updatedTable = await tx.orm.public
          .SeatingTable.where((item) =>
            item.id.eq(id as Char<36>),
          )
          .update(data);

        const seatedMembers = await tx.orm.public
          .FamilyMember.where((member) =>
            member.NumMesa.eq(table.number),
          )
          .all();

        for (const member of seatedMembers) {
          await tx.orm.public.FamilyMember.where((item) =>
            item.id.eq(member.id),
          ).update({
            NumMesa: newNumber,
          });
        }

        return updatedTable;
      });

      return NextResponse.json(updated, { status: 200 });
    }

    const updated = await db.orm.public.SeatingTable
      .where((item) => item.id.eq(id as Char<36>))
      .update(data);

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error(
      "PATCH /api/admin/seating/tables/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Não foi possível atualizar a mesa.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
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

    const table = await db.orm.public.SeatingTable
      .where((item) => item.id.eq(id as Char<36>))
      .first();

    if (!table) {
      return NextResponse.json(
        { error: "Mesa não encontrada." },
        { status: 404 },
      );
    }

    await db.transaction(async (tx) => {
      const seatedMembers = await tx.orm.public
        .FamilyMember.where((member) =>
          member.NumMesa.eq(table.number),
        )
        .all();

      for (const member of seatedMembers) {
        await tx.orm.public.FamilyMember.where((item) =>
          item.id.eq(member.id),
        ).update({
          NumMesa: null,
        });
      }

      await tx.orm.public.SeatingTable.where((item) =>
        item.id.eq(id as Char<36>),
      ).delete();
    });

    return NextResponse.json(
      { ok: true },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "DELETE /api/admin/seating/tables/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível excluir a mesa.",
      },
      { status: 500 },
    );
  }
}
