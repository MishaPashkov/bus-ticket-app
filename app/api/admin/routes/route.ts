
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

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const stops: string[] = Array.isArray(body.stops)
      ? body.stops
          .filter((stop: unknown) => typeof stop === "string")
          .map((stop: string) => stop.trim())
          .filter((stop: string) => stop.length > 0)
      : [];

    // Перевірка зупинок
    if (
      stops.length < 2 ||
      stops.length > 30 ||
      stops.some((stop) => stop.length > 100) ||
      new Set(stops.map((stop) => stop.toLowerCase())).size !== stops.length
    ) {
      return NextResponse.json(
        {
          message:
            "Вкажіть від 2 до 30 різних зупинок. Назви не повинні перевищувати 100 символів.",
        },
        { status: 400 }
      );
    }

    if (description.length > 500) {
      return NextResponse.json(
        { message: "Опис не повинен перевищувати 500 символів" },
        { status: 400 }
      );
    }

    const name = `${stops[0]} — ${stops[stops.length - 1]}`;

    // Створення маршруту та зупинок у транзакції
    const route = await prisma.$transaction(async (tx) => {
      const newRoute = await tx.route.create({
        data: {
          name,
          description: description || null,
        },
      });

      for (let index = 0; index < stops.length; index++) {
        const stop = await tx.stop.create({
          data: {
            name: stops[index],
            city: stops[index],
          },
        });

        await tx.routeStop.create({
          data: {
            routeId: newRoute.id,
            stopId: stop.id,
            stopOrder: index + 1,
          },
        });
      }

      return newRoute;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Маршрут успішно створено",
        routeId: route.id,
        routeName: route.name,
        stopsCount: stops.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create route error:", error);

    return NextResponse.json(
      { message: "Помилка під час створення маршруту" },
      { status: 500 }
    );
  }
}
