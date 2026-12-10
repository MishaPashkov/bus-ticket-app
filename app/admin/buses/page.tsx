
import Link from "next/link";

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import AdminBusForm from "@/components/AdminBusForm";

export const instant = false;

export default async function AdminBusesPage() {
  await requireAdmin();

  const buses = await prisma.bus.findMany({
    include: {
      seats: {
        orderBy: {
          seatNumber: "asc",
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
          <h1 className="text-3xl font-bold">Керування автобусами</h1>
          <p className="text-gray-500 mt-2">
            Перегляд та додавання автобусів до системи
          </p>
        </div>

        <Link href="/admin" className="admin-back-link">
          ← Назад до панелі
        </Link>
      </div>

      <AdminBusForm />

      <h2 className="text-2xl font-bold mt-10 mb-5">
        Усі автобуси ({buses.length})
      </h2>

      {buses.length === 0 ? (
        <div className="admin-empty">
          Автобусів поки немає.
        </div>
      ) : (
        <div className="admin-buses-list">
          {buses.map((bus) => (
            <article className="admin-bus-card" key={bus.id}>
              <div className="admin-bus-header">
                <div>
                  <span className="admin-trip-id">
                    Автобус №{bus.id}
                  </span>
                  <h2>{bus.name}</h2>
                </div>

                <span className="admin-bus-number">
                  {bus.number}
                </span>
              </div>

              <div className="admin-bus-details">
                <div>
                  <span>Перевізник</span>
                  <strong>{bus.carrierName}</strong>
                </div>

                <div>
                  <span>Кількість місць</span>
                  <strong>{bus.capacity}</strong>
                </div>

                <div>
                  <span>Створено місць у базі</span>
                  <strong>{bus.seats.length}</strong>
                </div>

                <div>
                  <span>Кількість рейсів</span>
                  <strong>{bus._count.trips}</strong>
                </div>
              </div>

              <div className="admin-bus-seats">
                <span>Схема місць:</span>

                <div className="admin-seat-numbers">
                  {bus.seats.map((seat) => (
                    <span key={seat.id}>
                      {seat.seatNumber}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
