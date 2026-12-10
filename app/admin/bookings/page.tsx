
import Link from "next/link";

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import AdminBookingsList from "@/components/AdminBookingsList";

export const instant = false;

export default async function AdminBookingsPage() {
  await requireAdmin();

  const bookings = await prisma.booking.findMany({
    include: {
      user: true,
      trip: {
        include: {
          bus: true,
          route: {
            include: {
              routeStops: {
                orderBy: { stopOrder: "asc" },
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
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const formattedBookings = bookings.map((booking) => {
    const stops = booking.trip.route.routeStops;

    const routeName =
      stops.length >= 2
        ? `${stops[0].stop.city} — ${stops[stops.length - 1].stop.city}`
        : booking.trip.route.name;

    return {
      id: booking.id,
      userName: booking.user.name,
      userEmail: booking.user.email,
      routeName,
      busName: booking.trip.bus.name,
      departureTime: booking.trip.departureTime.toISOString(),
      createdAt: booking.createdAt.toISOString(),
      totalAmount: booking.totalAmount.toString(),
      status: booking.status,
      seats: booking.tripSeats.map((item) => item.seat.seatNumber),
      payments: booking.payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount.toString(),
        method: payment.method,
        status: payment.status,
        transactionId: payment.transactionId,
      })),
      tickets: booking.tripSeats
        .filter((item) => item.ticket !== null)
        .map((item) => item.ticket!.code),
    };
  });

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "CONFIRMED"
  ).length;

  const pendingCount = bookings.filter(
    (booking) => booking.status === "PENDING"
  ).length;

  const totalRevenue = bookings
    .filter((booking) => booking.status === "CONFIRMED")
    .reduce((sum, booking) => sum + Number(booking.totalAmount), 0);

  return (
    <main className="page-container admin-page">
      <div className="admin-header">
        <div>
          <p className="text-gray-500">Панель керування</p>
          <h1 className="text-3xl font-bold">
            Керування бронюваннями
          </h1>
          <p className="text-gray-500 mt-2">
            Перегляд замовлень та інформації про оплату
          </p>
        </div>

        <Link href="/admin" className="admin-back-link">
          ← Назад до панелі
        </Link>
      </div>

      <section className="admin-booking-stats">
        <div>
          <span>Усього бронювань</span>
          <strong>{bookings.length}</strong>
        </div>

        <div>
          <span>Підтверджені</span>
          <strong>{confirmedCount}</strong>
        </div>

        <div>
          <span>Очікують оплати</span>
          <strong>{pendingCount}</strong>
        </div>

        <div>
          <span>Сума підтверджених замовлень</span>
          <strong>{totalRevenue.toFixed(2)} грн</strong>
        </div>
      </section>

      <AdminBookingsList bookings={formattedBookings} />
    </main>
  );
}
