import Link from "next/link";

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import AdminTripForm from "@/components/AdminTripForm";
import AdminTripCancelButton from "@/components/AdminTripCancelButton";

export const instant = false;

export default async function AdminTripsPage() {
  await requireAdmin();

  const [trips, routes, buses] = await Promise.all([
    prisma.trip.findMany({
      include: {
        route: {
          include: {
            routeStops: {
              orderBy: { stopOrder: "asc" },
              include: { stop: true },
            },
          },
        },
        bus: true,
        tripSeats: {
          where: { status: "AVAILABLE" },
        },
      },
      orderBy: { departureTime: "desc" },
    }),

    prisma.route.findMany({
      orderBy: { id: "asc" },
    }),

    prisma.bus.findMany({
      orderBy: { id: "asc" },
    }),
  ]);

  const statusLabels: Record<string, string> = {
    SCHEDULED: "Запланований",
    CANCELLED: "Скасований",
    COMPLETED: "Завершений",
  };

  return (
    <main className="page-container admin-page">
      <div className="admin-header">
        <div>
          <p className="text-gray-500">Панель керування</p>
          <h1 className="text-3xl font-bold">Керування рейсами</h1>
          <p className="text-gray-500 mt-2">
            Перегляд та створення автобусних рейсів
          </p>
        </div>

        <Link href="/admin" className="admin-back-link">
          ← Назад до панелі
        </Link>
      </div>

      <AdminTripForm
        routes={routes.map((route) => ({
          id: route.id,
          name: route.name,
        }))}
        buses={buses.map((bus) => ({
          id: bus.id,
          name: bus.name,
          number: bus.number,
          capacity: bus.capacity,
        }))}
      />

      <h2 className="text-2xl font-bold mt-10 mb-5">
        Усі автобусні рейси ({trips.length})
      </h2>

      {trips.length === 0 ? (
        <div className="admin-empty">
          Рейсів поки немає.
        </div>
      ) : (
        <div className="admin-trips-list">
          {trips.map((trip) => {
            const stops = trip.route.routeStops;
            const from = stops[0]?.stop.city ?? "Невідомо";
            const to =
              stops[stops.length - 1]?.stop.city ?? "Невідомо";

            return (
              <article className="admin-trip-card" key={trip.id}>
                <div className="admin-trip-heading">
                  <div>
                    <span className="admin-trip-id">
                      Рейс №{trip.id}
                    </span>
                    <h2>{from} — {to}</h2>
                  </div>

                  <span
                    className={`admin-trip-status ${trip.status.toLowerCase()}`}
                  >
                    {statusLabels[trip.status] ?? trip.status}
                  </span>
                  <AdminTripCancelButton
                    tripId={trip.id}
                    disabled={
                        trip.status === "CANCELLED" ||
                        trip.status === "COMPLETED"
                    }
                    />
                </div>

                <div className="admin-trip-details">
                  <div>
                    <span>Відправлення</span>
                    <strong>
                      {new Date(trip.departureTime).toLocaleString("uk-UA")}
                    </strong>
                  </div>

                  <div>
                    <span>Прибуття</span>
                    <strong>
                      {new Date(trip.arrivalTime).toLocaleString("uk-UA")}
                    </strong>
                  </div>

                  <div>
                    <span>Автобус</span>
                    <strong>{trip.bus.name}</strong>
                  </div>

                  <div>
                    <span>Номер автобуса</span>
                    <strong>{trip.bus.number}</strong>
                  </div>

                  <div>
                    <span>Перевізник</span>
                    <strong>{trip.bus.carrierName}</strong>
                  </div>

                  <div>
                    <span>Вартість квитка</span>
                    <strong>{trip.price.toString()} грн</strong>
                  </div>

                  <div>
                    <span>Вільні місця</span>
                    <strong>
                      {trip.tripSeats.length} / {trip.bus.capacity}
                    </strong>
                  </div>
                </div>

                <div className="admin-trip-stops">
                  <span>Зупинки маршруту:</span>
                  <p>
                    {stops.map((item) => item.stop.city).join(" → ")}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}