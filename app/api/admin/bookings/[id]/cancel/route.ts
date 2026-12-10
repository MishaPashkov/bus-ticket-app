
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Перевіряємо авторизацію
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

    // Перевіряємо роль адміністратора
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
    const bookingId = Number(id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID бронювання" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      if (booking.status !== "PENDING") {
        throw new Error("BOOKING_NOT_PENDING");
      }

      // Змінюємо статус лише якщо бронювання досі очікує оплати
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: "PENDING",
        },
        data: {
          status: "CANCELLED",
        },
      });

      if (updated.count !== 1) {
        throw new Error("BOOKING_ALREADY_CHANGED");
      }

      // Звільняємо зарезервовані місця
      const releasedSeats = await tx.tripSeat.updateMany({
        where: {
          bookingId,
          status: "RESERVED",
        },
        data: {
          status: "AVAILABLE",
          bookingId: null,
        },
      });

      // Позначаємо незавершені платежі як невдалі
      await tx.payment.updateMany({
        where: {
          bookingId,
          status: "PENDING",
        },
        data: {
          status: "FAILED",
        },
      });

      return releasedSeats.count;
    });

    return NextResponse.json({
      success: true,
      message: "Бронювання скасовано",
      releasedSeats: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        BOOKING_NOT_FOUND: "Бронювання не знайдено",
        BOOKING_NOT_PENDING:
          "Можна скасувати лише бронювання, що очікує оплати",
        BOOKING_ALREADY_CHANGED:
          "Статус бронювання вже було змінено",
      };

      if (messages[error.message]) {
        return NextResponse.json(
          { error: messages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error("Cancel booking error:", error);

    return NextResponse.json(
      { error: "Помилка під час скасування бронювання" },
      { status: 500 }
    );
  }
}
