import { db } from "@/src/prisma/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const items = await db.orm.public.GiftItem
      .orderBy((item) => item.createdAt.asc())
      .all();

    return NextResponse.json(
      items.map((item) => ({
        id: item.id,
        name: item.name,
        suggestedModel: item.suggestedModel,
        reserved: Boolean(item.reservedBy),
        createdAt: item.createdAt,
      })),
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error("GET /api/gifts/items error:", error);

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
