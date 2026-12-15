
import { NextResponse } from "next/server";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET() {
  await connection();

  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login to view your listings." },
        { status: 401 }
      );
    }

    const listings = await prisma.listing.findMany({
      where: {
        ownerId: session.userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ listings });
  } catch (error) {
    console.error("Fetch my listings error:", error);

    return NextResponse.json(
      { message: "Unable to fetch your listings." },
      { status: 500 }
    );
  }
}
