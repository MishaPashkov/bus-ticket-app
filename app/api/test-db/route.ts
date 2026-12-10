import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany();

    return NextResponse.json({
      success: true,
      message: "Підключення до PostgreSQL успішне!",
      usersCount: users.length,
    });
  } catch (error) {
    console.error("Database error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Помилка підключення до бази даних",
      },
      { status: 500 }
    );
  }
}