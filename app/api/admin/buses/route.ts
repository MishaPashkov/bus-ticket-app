
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    // Перевірка авторизації
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Необхідно авторизуватися" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload || typeof payload.id !== "number") {
      return NextResponse.json(
        { message: "Недійсний токен авторизації" },
        { status: 401 }
      );
    }

    // Перевірка ролі адміністратора
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { role: true },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Недостатньо прав доступу" },
        { status: 403 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    const number =
      typeof body.number === "string" ? body.number.trim() : "";
    const carrierName =
      typeof body.carrierName === "string"
        ? body.carrierName.trim()
        : "";
    const capacity = Number(body.capacity);

    // Перевірка даних
    if (
      name.length < 2 ||
      name.length > 100 ||
      number.length < 3 ||
      number.length > 20 ||
      carrierName.length < 2 ||
      carrierName.length > 100 ||
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 100
    ) {
      return NextResponse.json(
        {
          message:
            "Перевірте назву, номер, перевізника та кількість місць (від 1 до 100)",
        },
        { status: 400 }
      );
    }

    // Створення автобуса та його місць
    const bus = await prisma.bus.create({
      data: {
        name,
        number,
        carrierName,
        capacity,
        seats: {
          create: Array.from({ length: capacity }, (_, index) => ({
            seatNumber: index + 1,
            seatType: "STANDARD",
          })),
        },
      },
      include: {
        seats: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Автобус успішно додано",
        busId: bus.id,
        seatsCount: bus.seats.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create bus error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Автобус із таким номером уже існує" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Помилка під час додавання автобуса" },
      { status: 500 }
    );
  }
}
