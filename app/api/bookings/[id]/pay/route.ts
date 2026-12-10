import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

type Props = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: NextRequest,
  { params }: Props
) {
  try {
    // 1. Перевіряємо авторизацію
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Для оплати потрібно увійти в акаунт" },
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

    const userId = payload.id as number;

    const { id } = await params;
    const bookingId = Number(id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json(
        { message: "Некоректний номер бронювання" },
        { status: 400 }
      );
    }

    // 2. Виконуємо оплату в транзакції
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({
        where: {
          id: bookingId,
          userId: userId,
        },
      });

      if (!booking) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      if (booking.status !== "PENDING") {
        throw new Error("BOOKING_NOT_PENDING");
      }

      const now = new Date();

      // 3. Перевіряємо термін дії бронювання
      if (!booking.expiresAt || booking.expiresAt <= now) {
        await tx.booking.update({
          where: { id: bookingId },
          data: { status: "EXPIRED" },
        });

        await tx.tripSeat.updateMany({
          where: {
            bookingId,
            status: "RESERVED",
          },
          data: {
            status: "AVAILABLE",
            bookingId: null,
          },
        });

        return { expired: true, tickets: [] };
      }

      // 4. Підтверджуємо бронювання лише якщо воно ще PENDING
      const bookingUpdate = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId: userId,
          status: "PENDING",
          expiresAt: { gt: now },
        },
        data: {
          status: "CONFIRMED",
        },
      });

      if (bookingUpdate.count !== 1) {
        throw new Error("BOOKING_NOT_PENDING");
      }

      // 5. Переводимо зарезервовані місця у статус BOOKED
      const seatsUpdate = await tx.tripSeat.updateMany({
        where: {
          bookingId,
          status: "RESERVED",
        },
        data: {
          status: "BOOKED",
        },
      });

      if (seatsUpdate.count === 0) {
        throw new Error("NO_RESERVED_SEATS");
      }

      // 6. Створюємо демонстраційний платіж
      await tx.payment.create({
        data: {
          bookingId,
          amount: booking.totalAmount,
          method: "CARD",
          status: "SUCCESS",
          transactionId: `DEMO-${randomUUID()}`,
        },
      });

      // 7. Створюємо електронний квиток для кожного місця
      const bookedSeats = await tx.tripSeat.findMany({
        where: {
          bookingId,
          status: "BOOKED",
        },
        include: {
          ticket: true,
        },
      });

      const tickets = [];

      for (const seat of bookedSeats) {
        if (seat.ticket) {
          continue;
        }

        const ticket = await tx.ticket.create({
          data: {
            tripSeatId: seat.id,
            code: `BUS-${randomUUID().toUpperCase()}`,
            status: "ACTIVE",
          },
        });

        tickets.push(ticket);
      }

      return {
        expired: false,
        tickets,
      };
    });

    if (result.expired) {
      return NextResponse.json(
        { message: "Термін бронювання минув. Місця звільнено." },
        { status: 410 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Демонстраційну оплату успішно виконано",
      tickets: result.tickets.map((ticket) => ({
        id: ticket.id,
        code: ticket.code,
      })),
    });
  } catch (error) {
    console.error("Payment error:", error);

    if (error instanceof Error) {
      if (error.message === "BOOKING_NOT_FOUND") {
        return NextResponse.json(
          { message: "Бронювання не знайдено" },
          { status: 404 }
        );
      }

      if (error.message === "BOOKING_NOT_PENDING") {
        return NextResponse.json(
          { message: "Це бронювання вже опрацьовано або недоступне для оплати" },
          { status: 409 }
        );
      }

      if (error.message === "NO_RESERVED_SEATS") {
        return NextResponse.json(
          { message: "Не знайдено зарезервованих місць для цього бронювання" },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { message: "Не вдалося виконати оплату" },
      { status: 500 }
    );
  }
}