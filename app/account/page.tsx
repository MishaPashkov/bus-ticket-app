
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const instant = false;

export default async function AccountPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  if (!token) redirect("/login");

  const payload = await verifyToken(token);

  if (!payload || typeof payload.id !== "number") {
    redirect("/login");
  }

  
  const user = await prisma.user.findUnique({
    where: { id: payload.id as number },
    include: {
      bookings: {
        orderBy: {
          createdAt: "desc",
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
      },
    },
  });


  if (!user) redirect("/login");

  const totalBookings = user.bookings.length;

  const confirmedBookings = user.bookings.filter(
    (booking) => booking.status === "CONFIRMED"
  ).length;

  const pendingBookings = user.bookings.filter(
    (booking) => booking.status === "PENDING"
  ).length;

  const totalTickets = user.bookings.reduce(
    (total, booking) => total + booking.tripSeats.filter(
      (seat) => seat.ticket !== null
    ).length,
    0
  );

  return (
    <main className="page-container account-page">
      <div className="account-heading">
        <div>
          <p className="account-subtitle">BUS TICKET</p>
          <h1>Особистий кабінет</h1>
          <p>Керуйте своїми поїздками та особистими даними.</p>
        </div>
      </div>

      <section className="account-card">
        <div className="account-profile">
          <div className="account-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2>Вітаємо, {user.name}!</h2>
            <p>Раді бачити вас у BusTicket</p>
          </div>
        </div>

        <div className="account-divider" />

        <h3>Особиста інформація</h3>

        <div className="account-info">
          <div className="account-info-item">
            <span>Ім'я</span>
            <strong>{user.name}</strong>
          </div>

          <div className="account-info-item">
            <span>Електронна пошта</span>
            <strong>{user.email}</strong>
          </div>

          <div className="account-info-item">
            <span>Тип облікового запису</span>
            <strong>
              {user.role === "ADMIN" ? "Адміністратор" : "Пасажир"}
            </strong>
          </div>
        </div>

        <div className="account-divider" />

        <h3>Мої поїздки</h3>

        <p className="account-trips-description">
          Переглядайте доступні автобусні рейси та бронюйте квитки онлайн.
        </p>
        
        <section className="account-stats">
          <div className="account-stat-card">
            <span>Усього бронювань</span>
            <strong>{totalBookings}</strong>
          </div>

          <div className="account-stat-card">
            <span>Підтверджені</span>
            <strong>{confirmedBookings}</strong>
          </div>

          <div className="account-stat-card">
            <span>Очікують оплати</span>
            <strong>{pendingBookings}</strong>
          </div>

          <div className="account-stat-card">
            <span>Електронні квитки</span>
            <strong>{totalTickets}</strong>
          </div>
        </section>

        <section className="account-bookings">
          <h2 className="text-2xl font-bold mb-5">
            Історія моїх поїздок
          </h2>

          {user.bookings.length === 0 ? (
            <div className="empty-bookings">
              <p>У тебе поки немає бронювань.</p>

              <a href="/trips" className="primary-button inline-block mt-4">
                Знайти автобус
              </a>
            </div>
          ) : (
            <div className="account-bookings-list">
              {user.bookings.map((booking) => {
                const stops = booking.trip.route.routeStops;

                const from = stops[0]?.stop.city ?? "Не вказано";
                const to = stops[stops.length - 1]?.stop.city ?? "Не вказано";

                const statusLabels: Record<string, string> = {
                  PENDING: "Очікує оплати",
                  CONFIRMED: "Підтверджено",
                  CANCELLED: "Скасовано",
                  EXPIRED: "Термін минув",
                };

                return (
                  <article key={booking.id} className="account-booking-card">
                    <div className="account-booking-header">
                      <div>
                        <h3 className="font-bold text-lg">
                          {from} — {to}
                        </h3>

                        <p className="text-sm text-gray-500">
                          Бронювання №{booking.id}
                        </p>
                      </div>

                      <span
                        className={`booking-status-label ${
                          booking.status === "CONFIRMED"
                            ? "confirmed"
                            : booking.status === "PENDING"
                              ? "pending"
                              : "inactive"
                        }`}
                      >
                        {statusLabels[booking.status] ?? booking.status}
                      </span>
                    </div>

                    <div className="account-booking-details">
                      <p>
                        <strong>Відправлення:</strong>{" "}
                        {booking.trip.departureTime.toLocaleString("uk-UA")}
                      </p>

                      <p>
                        <strong>Автобус:</strong> {booking.trip.bus.name}
                      </p>

                      <p>
                        <strong>Місця:</strong>{" "}
                        {booking.tripSeats
                          .map((item) => item.seat.seatNumber)
                          .join(", ") || "Не вибрано"}
                      </p>

                      <p>
                        <strong>Вартість:</strong>{" "}
                        {Number(booking.totalAmount).toFixed(2)} грн
                      </p>
                    </div>

                    <div className="account-booking-footer">
                      <a
                        href={`/bookings/${booking.id}`}
                        className="text-blue-600 font-semibold"
                      >
                        Детальніше →
                      </a>

                      {booking.status === "CONFIRMED" && (
                        <span className="text-green-700 text-sm">
                          Квитків:{" "}
                          {booking.tripSeats.filter(
                            (item) => item.ticket !== null
                          ).length}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="account-actions">
          <a href="/trips" className="primary-button">
            Знайти автобусний рейс
          </a>

          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
