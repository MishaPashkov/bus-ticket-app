import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    // 1. Перевіряємо авторизацію користувача
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Для бронювання потрібно увійти в акаунт" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload || typeof payload.id !== "number") {
      return NextResponse.json(
        { message: "Необхідно повторно авторизуватися" },
        { status: 401 }
      );
    }

    const userId = payload.id;

    // 2. Отримуємо дані запиту
    const body = await request.json();

    const tripId = body.tripId;
    const seatIds = body.seatIds;

    if (
      !Number.isInteger(tripId) ||
      tripId <= 0 ||
      !Array.isArray(seatIds) ||
      seatIds.length === 0 ||
      seatIds.length > 20 ||
      !seatIds.every(
        (id: unknown) => Number.isInteger(id) && Number(id) > 0
      )
    ) {
      return NextResponse.json(
        { message: "Некоректні дані бронювання" },
        { status: 400 }
      );
    }

    // Не дозволяємо передавати одне місце декілька разів
    const uniqueSeatIds = [...new Set(seatIds as number[])];

    if (uniqueSeatIds.length !== seatIds.length) {
      return NextResponse.json(
        { message: "У списку є повторювані місця" },
        { status: 400 }
      );
    }

    // 3. Створюємо бронювання в транзакції
    const booking = await prisma.$transaction(async (tx) => {
      const now = new Date();

      // Знаходимо рейс
      const trip = await tx.trip.findFirst({
        where: {
          id: tripId,
          status: "SCHEDULED",
          departureTime: { gt: now },
        },
      });

      if (!trip) {
        throw new Error("TRIP_NOT_AVAILABLE");
      }

      // Звільняємо місця прострочених бронювань
      const expiredBookings = await tx.booking.findMany({
        where: {
          tripId,
          status: "PENDING",
          expiresAt: { lte: now },
        },
        select: { id: true },
      });

      if (expiredBookings.length > 0) {
        const expiredIds = expiredBookings.map((item) => item.id);

        await tx.tripSeat.updateMany({
          where: {
            bookingId: { in: expiredIds },
            status: "RESERVED",
          },
          data: {
            status: "AVAILABLE",
            bookingId: null,
          },
        });

        await tx.booking.updateMany({
          where: {
            id: { in: expiredIds },
            status: "PENDING",
          },
          data: {
            status: "EXPIRED",
          },
        });
      }

      // Позначаємо вибрані місця як зарезервовані.
      // Якщо хоча б одне вже недоступне, транзакція скасується.
      const reservedSeats = await tx.tripSeat.updateMany({
        where: {
          id: { in: uniqueSeatIds },
          tripId,
          status: "AVAILABLE",
        },
        data: {
          status: "RESERVED",
        },
      });

      if (reservedSeats.count !== uniqueSeatIds.length) {
        throw new Error("SEATS_UNAVAILABLE");
      }

      // Розраховуємо суму на сервері
      const totalAmount = Number(trip.price) * uniqueSeatIds.length;

      // Створюємо запис бронювання
      const newBooking = await tx.booking.create({
        data: {
          userId,
          tripId,
          totalAmount,
          status: "PENDING",
          expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
        },
      });

      // Прив'язуємо зарезервовані місця до бронювання
      await tx.tripSeat.updateMany({
        where: {
          id: { in: uniqueSeatIds },
          tripId,
          status: "RESERVED",
          bookingId: null,
        },
        data: {
          bookingId: newBooking.id,
        },
      });

      return newBooking;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Місця успішно заброньовано",
        bookingId: booking.id,
        totalAmount: Number(booking.totalAmount),
        expiresAt: booking.expiresAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking error:", error);

    if (error instanceof Error) {
      if (error.message === "SEATS_UNAVAILABLE") {
        return NextResponse.json(
          { message: "Одне або декілька вибраних місць уже зайняті. Оновіть сторінку." },
          { status: 409 }
        );
      }

      if (error.message === "TRIP_NOT_AVAILABLE") {
        return NextResponse.json(
          { message: "Цей рейс більше недоступний для бронювання" },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      { message: "Не вдалося створити бронювання" },
      { status: 500 }
    );
  }
}