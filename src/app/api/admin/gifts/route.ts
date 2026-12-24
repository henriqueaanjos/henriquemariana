import { db } from "@/src/prisma/db";
import { requireAdminSession } from "@/src/services/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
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

    const items = await db.orm.public.GiftItem
      .orderBy((item) => item.createdAt.asc())
      .all();

    return NextResponse.json([...items], {
      status: 200,
    });
  } catch (error) {
    console.error("GET /api/admin/gifts error:", error);

    return NextResponse.json(
      {
        error: "Não foi possível buscar a lista de presentes.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function POST(request: Request) {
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

    const item = await db.orm.public.GiftItem.create({
      name,
      suggestedModel,
    });

    return NextResponse.json(item, {
      status: 201,
    });
  } catch (error) {
    console.error("POST /api/admin/gifts error:", error);

    return NextResponse.json(
      {
        error: "Não foi possível cadastrar o presente.",
      },
      {
        status: 500,
      },
    );
  }
}
