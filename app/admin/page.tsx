import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [
    usersCount,
    busesCount,
    routesCount,
    tripsCount,
    bookingsCount,
    confirmedBookings,
    paymentsCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.bus.count(),
    prisma.route.count(),
    prisma.trip.count(),
    prisma.booking.count(),
    prisma.booking.count({
      where: { status: "CONFIRMED" },
    }),
    prisma.payment.count({
      where: { status: "SUCCESS" },
    }),
  ]);

  const stats = [
    { title: "Користувачі", value: usersCount },
    { title: "Автобуси", value: busesCount },
    { title: "Маршрути", value: routesCount },
    { title: "Рейси", value: tripsCount },
    { title: "Усі бронювання", value: bookingsCount },
    { title: "Підтверджені бронювання", value: confirmedBookings },
    { title: "Успішні оплати", value: paymentsCount },
  ];

  return (
    <main className="page-container admin-page">
      <div className="admin-header">
        <div>
          <p className="text-gray-500">Панель керування</p>
          <h1 className="text-3xl font-bold">
            Вітаємо, {admin.name}!
          </h1>
          <p className="text-gray-500 mt-2">
            Адміністрування системи BusTicket
          </p>
        </div>

        <Link href="/account" className="admin-back-link">
          Особистий кабінет
        </Link>
      </div>

      <h2 className="text-2xl font-bold mb-5">
        Статистика системи
      </h2>

      <section className="admin-stats">
        {stats.map((item) => (
          <div className="admin-stat-card" key={item.title}>
            <span>{item.title}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </section>

      <h2 className="text-2xl font-bold mt-10 mb-5">
        Керування системою
      </h2>

      <section className="admin-actions">
        <Link href="/admin/trips" className="admin-action-card">
          <span className="admin-action-icon">🚌</span>
          <strong>Керування рейсами</strong>
          <span>Перегляд та додавання автобусних рейсів</span>
        </Link>

        <Link href="/admin/bookings" className="admin-action-card">
          <span className="admin-action-icon">🎫</span>
          <strong>Бронювання</strong>
          <span>Перегляд замовлень пасажирів</span>
        </Link>

        <Link href="/admin/buses" className="admin-action-card">
          <span className="admin-action-icon">🚍</span>
          <strong>Автобуси</strong>
          <span>Інформація про автобуси та їхні місця</span>
        </Link>

        <Link href="/admin/routes" className="admin-action-card">
          <span className="admin-action-icon">📍</span>
          <strong>Маршрути</strong>
          <span>Керування зупинками та напрямками</span>
        </Link>
      </section>
    </main>
  );
}