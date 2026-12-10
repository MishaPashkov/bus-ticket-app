
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";


export const instant = false;

const bookingStatusLabels: Record<string, string> = {
  PENDING: "Очікує оплати",
  CONFIRMED: "Підтверджене",
  CANCELLED: "Скасоване",
  EXPIRED: "Термін бронювання минув",
};

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Очікує оплати",
  SUCCESS: "Успішна",
  FAILED: "Неуспішна",
  REFUNDED: "Повернено",
};

const ticketStatusLabels: Record<string, string> = {
  ACTIVE: "Дійсний",
  USED: "Використаний",
  CANCELLED: "Скасований",
};

export default async function BookingsPage() {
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

  // Отримуємо бронювання поточного користувача
  const bookings = await prisma.booking.findMany({
    where: {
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
      payments: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="page-container">
      <div className="bookings-page-header">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            Мої бронювання
          </h1>

          <p className="text-gray-600">
            Історія замовлень та електронних квитків.
          </p>
        </div>

        <Link href="/trips" className="primary-button">
          Знайти рейс
        </Link>
      </div>

      <div className="bookings-total">
        Усього бронювань: <strong>{bookings.length}</strong>
      </div>

      {bookings.length === 0 ? (
        <div className="bookings-empty">
          <h2>У вас поки немає бронювань</h2>

          <p>
            Знайдіть потрібний автобусний рейс та забронюйте місця.
          </p>

          <Link href="/trips" className="primary-button">
            Переглянути рейси
          </Link>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => {
            const stops = booking.trip.route.routeStops;

            const routeName =
              stops.length >= 2
                ? `${stops[0].stop.city} — ${stops[stops.length - 1].stop.city}`
                : booking.trip.route.name;

            const seatNumbers = booking.tripSeats.map(
              (tripSeat) => tripSeat.seat.seatNumber
            );

            return (
              <article
                className="booking-card"
                key={booking.id}
              >
                <div className="booking-card-header">
                  <div>
                    <span className="booking-number">
                      Замовлення №{booking.id}
                    </span>

                    <h2>{routeName}</h2>
                  </div>

                  <span
                    className={`booking-status ${booking.status.toLowerCase()}`}
                  >
                    {bookingStatusLabels[booking.status] ??
                      booking.status}
                  </span>
                </div>

                <div className="booking-details-grid">
                  <div>
                    <span>Автобус</span>
                    <strong>{booking.trip.bus.name}</strong>
                  </div>

                  <div>
                    <span>Перевізник</span>
                    <strong>{booking.trip.bus.carrierName}</strong>
                  </div>

                  <div>
                    <span>Відправлення</span>
                    <strong>
                      {new Date(
                        booking.trip.departureTime
                      ).toLocaleString("uk-UA")}
                    </strong>
                  </div>

                  <div>
                    <span>Прибуття</span>
                    <strong>
                      {new Date(
                        booking.trip.arrivalTime
                      ).toLocaleString("uk-UA")}
                    </strong>
                  </div>

                  <div>
                    <span>Місця</span>
                    <strong>
                      {seatNumbers.length > 0
                        ? seatNumbers.join(", ")
                        : "Немає заброньованих місць"}
                    </strong>
                  </div>

                  <div>
                    <span>Сума</span>
                    <strong>{booking.totalAmount.toString()} грн</strong>
                  </div>
                </div>

                <div className="booking-payment-info">
                  <h3>Оплата</h3>

                  {booking.payments.length === 0 ? (
                    <p>Оплату ще не здійснено.</p>
                  ) : (
                    booking.payments.map((payment) => (
                      <div
                        className="booking-payment-row"
                        key={payment.id}
                      >
                        <span>
                          {payment.amount.toString()} грн
                        </span>

                        <span>
                          {paymentStatusLabels[payment.status] ??
                            payment.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {booking.tripSeats.some(
                  (tripSeat) => tripSeat.ticket
                ) && (
                  <div className="booking-tickets">
                    <h3>Електронні квитки</h3>

                    {booking.tripSeats.map((tripSeat) => {
                      if (!tripSeat.ticket) return null;

                      return (
                        <div
                          className="booking-ticket-row"
                          key={tripSeat.ticket.id}
                        >
                          <span>
                            Місце {tripSeat.seat.seatNumber}
                          </span>

                          <strong>{tripSeat.ticket.code}</strong>

                          <span>
                            {ticketStatusLabels[
                              tripSeat.ticket.status
                            ] ?? tripSeat.ticket.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="booking-card-footer">
                  <span>
                    Створено:{" "}
                    {new Date(booking.createdAt).toLocaleString("uk-UA")}
                  </span>

                  <Link href={`/bookings/${booking.id}`}>
                    Детальніше
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
