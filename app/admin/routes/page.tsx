
import Link from "next/link";

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import AdminRouteForm from "@/components/AdminRouteForm";

export const instant = false;

export default async function AdminRoutesPage() {
  await requireAdmin();

  const routes = await prisma.route.findMany({
    include: {
      routeStops: {
        orderBy: {
          stopOrder: "asc",
        },
        include: {
          stop: true,
        },
      },
      _count: {
        select: {
          trips: true,
        },
      },
    },
    orderBy: {
      id: "desc",
    },
  });

  return (
    <main className="page-container admin-page">
      <div className="admin-header">
        <div>
          <p className="text-gray-500">Панель керування</p>
          <h1 className="text-3xl font-bold">Керування маршрутами</h1>
          <p className="text-gray-500 mt-2">
            Перегляд та створення маршрутів міжміських перевезень
          </p>
        </div>

        <Link href="/admin" className="admin-back-link">
          ← Назад до панелі
        </Link>
      </div>

      <AdminRouteForm />

      <h2 className="text-2xl font-bold mt-10 mb-5">
        Усі маршрути ({routes.length})
      </h2>

      {routes.length === 0 ? (
        <div className="admin-empty">
          Маршрутів поки немає.
        </div>
      ) : (
        <div className="admin-routes-list">
          {routes.map((route) => (
            <article className="admin-route-card" key={route.id}>
              <div className="admin-route-header">
                <div>
                  <span className="admin-trip-id">
                    Маршрут №{route.id}
                  </span>
                  <h2>{route.name}</h2>
                </div>

                <span className="admin-route-count">
                  {route._count.trips} рейсів
                </span>
              </div>

              {route.description && (
                <p className="admin-route-description">
                  {route.description}
                </p>
              )}

              <div className="admin-route-stops">
                <span>Послідовність зупинок:</span>

                <div className="admin-route-stop-list">
                  {route.routeStops.map((item) => (
                    <div
                      className="admin-route-stop"
                      key={item.id}
                    >
                      <span className="admin-route-stop-number">
                        {item.stopOrder}
                      </span>

                      <strong>{item.stop.city}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <p className="admin-route-total">
                Усього зупинок: {route.routeStops.length}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
