
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Перевірка авторизації
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Необхідно авторизуватися" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload || typeof payload.id !== "number") {
      return NextResponse.json(
        { error: "Недійсний токен" },
        { status: 401 }
      );
    }

    // Перевірка ролі адміністратора через БД
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { role: true },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Доступ заборонено" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const tripId = Number(id);

    if (!Number.isInteger(tripId) || tripId <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID рейсу" },
        { status: 400 }
      );
    }

    // Усі зміни виконуються в одній транзакції
    await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id: tripId },
      });

      if (!trip) {
        throw new Error("TRIP_NOT_FOUND");
      }

      if (trip.status === "CANCELLED") {
        throw new Error("TRIP_ALREADY_CANCELLED");
      }

      if (trip.status === "COMPLETED") {
        throw new Error("TRIP_ALREADY_COMPLETED");
      }

      // Отримуємо бронювання рейсу
      const bookings = await tx.booking.findMany({
        where: {
          tripId,
          status: {
            in: ["PENDING", "CONFIRMED"],
          },
        },
        select: { id: true },
      });

      const bookingIds = bookings.map((booking) => booking.id);

      if (bookingIds.length > 0) {
        // Скасовуємо бронювання
        await tx.booking.updateMany({
          where: {
            id: { in: bookingIds },
          },
          data: {
            status: "CANCELLED",
          },
        });

        // Імітуємо повернення успішних платежів
        await tx.payment.updateMany({
          where: {
            bookingId: { in: bookingIds },
            status: "SUCCESS",
          },
          data: {
            status: "REFUNDED",
          },
        });

        // Незавершені платежі позначаємо невдалими
        await tx.payment.updateMany({
          where: {
            bookingId: { in: bookingIds },
            status: "PENDING",
          },
          data: {
            status: "FAILED",
          },
        });
      }

      // Скасовуємо всі квитки цього рейсу
      await tx.ticket.updateMany({
        where: {
          tripSeat: {
            tripId,
          },
        },
        data: {
          status: "CANCELLED",
        },
      });

      // Звільняємо всі місця
      await tx.tripSeat.updateMany({
        where: { tripId },
        data: {
          status: "AVAILABLE",
          bookingId: null,
        },
      });

      // Змінюємо статус рейсу
      await tx.trip.update({
        where: { id: tripId },
        data: {
          status: "CANCELLED",
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Рейс успішно скасовано",
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        TRIP_NOT_FOUND: "Рейс не знайдено",
        TRIP_ALREADY_CANCELLED: "Цей рейс уже скасовано",
        TRIP_ALREADY_COMPLETED: "Не можна скасувати завершений рейс",
      };

      if (messages[error.message]) {
        return NextResponse.json(
          { error: messages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error("Cancel trip error:", error);

    return NextResponse.json(
      { error: "Помилка під час скасування рейсу" },
      { status: 500 }
    );
  }
}
