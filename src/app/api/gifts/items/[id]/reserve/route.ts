import { db } from "@/src/prisma/db";
import { Char } from "@prisma/orm-postgres/target/codec-types";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(
  request: Request,
  context: RouteContext,
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          error: "ID do presente é obrigatório.",
        },
        {
          status: 400,
        },
      );
    }

    const body = await request.json();
    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        {
          error: "Digite o nome de quem está reservando.",
        },
        {
          status: 400,
        },
      );
    }

    const item = await db.orm.public.GiftItem
      .where((p) => p.id.eq(id as Char<36>))
      .first();

    if (!item) {
      return NextResponse.json(
        {
          error: "Presente não encontrado.",
        },
        {
          status: 404,
        },
      );
    }

    if (item.reservedBy) {
      return NextResponse.json(
        {
          error: "Este presente já foi reservado.",
        },
        {
          status: 409,
        },
      );
    }

    const updated = await db.orm.public.GiftItem
      .where((p) => p.id.eq(id as Char<36>))
      .update({
        reservedBy: name,
        reservedAt: new Date().toISOString(),
      });

    if (!updated) {
      return NextResponse.json(
        {
          error: "Presente não encontrado.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json(
      {
        id: updated.id,
        name: updated.name,
        suggestedModel: updated.suggestedModel,
        reserved: Boolean(updated.reservedBy),
        createdAt: updated.createdAt,
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error(
      "POST /api/gifts/items/[id]/reserve error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível reservar o presente.",
      },
      {
        status: 500,
      },
    );
  }
}
