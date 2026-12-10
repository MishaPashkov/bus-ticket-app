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

    // Перевірка ролі безпосередньо в базі даних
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

    // Отримання даних форми
    const body = await request.json();

    const routeId = Number(body.routeId);
    const busId = Number(body.busId);
    const departureTime = new Date(body.departureTime);
    const arrivalTime = new Date(body.arrivalTime);
    const price = Number(body.price);

    // Перевірка введених даних
    if (
      !Number.isInteger(routeId) ||
      !Number.isInteger(busId) ||
      routeId <= 0 ||
      busId <= 0 ||
      !body.departureTime ||
      !body.arrivalTime ||
      !Number.isFinite(departureTime.getTime()) ||
      !Number.isFinite(arrivalTime.getTime()) ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return NextResponse.json(
        { message: "Перевірте правильність введених даних" },
        { status: 400 }
      );
    }

    if (
      departureTime <= new Date() ||
      arrivalTime <= departureTime
    ) {
      return NextResponse.json(
        {
          message:
            "Відправлення має бути в майбутньому, а прибуття — пізніше відправлення",
        },
        { status: 400 }
      );
    }

    // Перевірка маршруту та автобуса
    const [route, bus] = await Promise.all([
      prisma.route.findUnique({
        where: { id: routeId },
        include: { routeStops: true },
      }),
      prisma.bus.findUnique({
        where: { id: busId },
        include: { seats: true },
      }),
    ]);

    if (!route || route.routeStops.length < 2) {
      return NextResponse.json(
        { message: "Маршрут не знайдено або він не має достатньо зупинок" },
        { status: 404 }
      );
    }

    if (!bus || bus.seats.length === 0) {
      return NextResponse.json(
        { message: "Автобус не знайдено або для нього не створено місця" },
        { status: 404 }
      );
    }

    // Створення рейсу та його місць в одній транзакції
    const trip = await prisma.trip.create({
      data: {
        routeId,
        busId,
        departureTime,
        arrivalTime,
        price,
        status: "SCHEDULED",
        tripSeats: {
          create: bus.seats.map((seat) => ({
            seatId: seat.id,
            status: "AVAILABLE",
          })),
        },
      },
      include: {
        tripSeats: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Рейс успішно створено",
        tripId: trip.id,
        seatsCount: trip.tripSeats.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create trip error:", error);

    return NextResponse.json(
      { message: "Помилка під час створення рейсу" },
      { status: 500 }
    );
  }
}