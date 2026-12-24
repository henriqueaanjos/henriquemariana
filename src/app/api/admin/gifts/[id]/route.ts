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
    const suggestedModel =
      typeof body.suggestedModel === "string"
        ? body.suggestedModel.trim()
        : "";

    if (!name || !suggestedModel) {
      return NextResponse.json(
        {
          error:
            "O produto e a sugestão de modelo são obrigatórios.",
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

    const updated = await db.orm.public.GiftItem
      .where((p) => p.id.eq(id as Char<36>))
      .update({
        name,
        suggestedModel,
      });

    return NextResponse.json(updated, {
      status: 200,
    });
  } catch (error) {
    console.error(
      "PATCH /api/admin/gifts/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível atualizar o presente.",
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

    await db.orm.public.GiftItem
      .where((p) => p.id.eq(id as Char<36>))
      .delete();

    return NextResponse.json(
      {
        success: true,
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error(
      "DELETE /api/admin/gifts/[id] error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Não foi possível excluir o presente.",
      },
      {
        status: 500,
      },
    );
  }
}
