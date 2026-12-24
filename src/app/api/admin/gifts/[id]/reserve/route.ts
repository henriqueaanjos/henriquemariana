import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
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
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        {
          error: "Não autorizado.",
        },
        {
          status: 401,
        },
      );
    }

    const { id } = await context.params;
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

    return NextResponse.json(updated, {
      status: 200,
    });
  } catch (error) {
    console.error(
      "POST /api/admin/gifts/[id]/reserve error:",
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

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  try {
    const isAdmin = await requireAdminSession();

    if (!isAdmin) {
      return NextResponse.json(
        {
          error: "Não autorizado.",
        },
        {
          status: 401,
        },
      );
    }

    const { id } = await context.params;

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

    const updated = await db.orm.public.GiftItem
      .where((p) => p.id.eq(id as Char<36>))
      .update({
        reservedBy: null,
        reservedAt: null,
      });

    return NextResponse.json(updated, {
      status: 200,
    });
  } catch (error) {
    console.error(
      "DELETE /api/admin/gifts/[id]/reserve error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível cancelar a reserva.",
      },
      {
        status: 500,
      },
    );
  }
}
