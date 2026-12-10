import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import PaymentButton from "@/components/PaymentButton";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function BookingDetailsPage({ params }: Props) {
  const { id } = await params;
  const bookingId = Number(id);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    notFound();
  }

  // Перевіряємо авторизацію
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  if (!token) {
    redirect("/login");
  }

  const payload = await verifyToken(token);

  if (!payload || typeof payload.id !== "number") {
    redirect("/login");
  }

  // Отримуємо бронювання лише поточного користувача
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      userId: payload.id,
    },
    include: {
      trip: {
        include: {
          bus: true,
          route: {
            include: {
              routeStops: {
                orderBy: {
                  stopOrder: "asc",
                },
                include: {
                  stop: true,
                },
              },
            },
          },
        },
      },
      tripSeats: {
        include: {
          seat: true,
          ticket: true,
        },
        orderBy: {
          seat: {
            seatNumber: "asc",
          },
        },
      },
    },
  });

  if (!booking) {
    notFound();
  }

  const stops = booking.trip.route.routeStops;
  const departure = stops[0]?.stop.city ?? "Не вказано";
  const arrival = stops[stops.length - 1]?.stop.city ?? "Не вказано";

  const statusLabels: Record<string, string> = {
    PENDING: "Очікує оплати",
    CONFIRMED: "Підтверджено",
    CANCELLED: "Скасовано",
    EXPIRED: "Термін бронювання минув",
  };

  const isExpired =
    booking.status === "PENDING" &&
    booking.expiresAt !== null &&
    booking.expiresAt <= new Date();

  const statusText = isExpired
    ? "Термін бронювання минув"
    : statusLabels[booking.status] ?? booking.status;

  return (
    <main className="page-container booking-page">
      <div className="booking-header">
        <div>
          <h1 className="text-3xl font-bold">
            Ваше бронювання
          </h1>

          <p className="text-gray-500 mt-2">
            Номер бронювання: #{booking.id}
          </p>
        </div>

        <Link
          href="/bookings"
          className="booking-back-link"
        >
          ← До всіх бронювань
        </Link>
      </div>

      <section className="booking-card">
        <div className="booking-status">
          <span className="text-gray-500">Статус:</span>

          <strong
            className={
              isExpired || booking.status === "CANCELLED"
                ? "text-red-600"
                : booking.status === "CONFIRMED"
                  ? "text-green-600"
                  : "text-orange-600"
            }
          >
            {statusText}
          </strong>
        </div>

        <h2 className="text-xl font-semibold mb-4">
          Інформація про поїздку
        </h2>

        <div className="booking-info">
          <div>
            <span>Маршрут</span>
            <strong>
              {departure} — {arrival}
            </strong>
          </div>

          <div>
            <span>Дата відправлення</span>
            <strong>
              {booking.trip.departureTime.toLocaleString("uk-UA")}
            </strong>
          </div>

          <div>
            <span>Дата прибуття</span>
            <strong>
              {booking.trip.arrivalTime.toLocaleString("uk-UA")}
            </strong>
          </div>

          <div>
            <span>Автобус</span>
            <strong>{booking.trip.bus.name}</strong>
          </div>

          <div>
            <span>Перевізник</span>
            <strong>{booking.trip.bus.carrierName}</strong>
          </div>
        </div>

        <div className="booking-divider" />

        <h2 className="text-xl font-semibold mb-4">
          Вибрані місця
        </h2>

        <div className="booking-seats">
          {booking.tripSeats.map((item) => (
            <span key={item.id} className="booking-seat">
              Місце {item.seat.seatNumber}
            </span>
          ))}
        </div>

        <div className="booking-divider" />

        <div className="booking-total">
          <span>Загальна вартість</span>
          <strong>
            {Number(booking.totalAmount).toFixed(2)} грн
          </strong>
        </div>

        {booking.expiresAt && booking.status === "PENDING" && (
          <p className="booking-expiry">
            {isExpired
              ? "Час оплати цього бронювання минув."
              : `Оплатити бронювання потрібно до ${booking.expiresAt.toLocaleString("uk-UA")}.`}
          </p>
        )}

        {booking.status === "PENDING" && !isExpired && (
          <p className="text-gray-500 mt-4">
            Після завершення оплати бронювання буде підтверджено.
          </p>
        )}

        {booking.status === "PENDING" &&
          booking.expiresAt &&
          booking.expiresAt > new Date() && (
            <PaymentButton bookingId={booking.id} />
          )}

        {booking.status === "CONFIRMED" && (
          <div className="mt-6">
            <h2 className="text-xl font-semibold mb-4">
              Електронні квитки
            </h2>

            <div className="space-y-4">
              {booking.tripSeats.map((item) => (
                <div
                  key={item.id}
                  className="border border-green-200 bg-green-50 rounded-xl p-4"
                >
                  <p className="font-semibold text-green-800">
                    Квиток на місце {item.seat.seatNumber}
                  </p>

                  {item.ticket ? (
                    <>
                      <p className="text-sm text-gray-600 mt-2">
                        Код квитка:
                      </p>

                      <p className="font-mono font-bold text-lg break-all">
                        {item.ticket.code}
                      </p>

                      <p className="text-sm text-green-700 mt-2">
                        Статус: активний
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-red-600">
                      Квиток не знайдено. Зверніться до адміністратора.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <Link href="/trips" className="primary-button inline-block mt-6">
          Повернутися до рейсів
        </Link>
      </section>
    </main>
  );
}