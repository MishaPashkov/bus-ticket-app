import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SeatSelection from "@/components/SeatSelection";
export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function TripDetailsPage({ params }: Props) {
  const { id } = await params;
  const tripId = Number(id);

  if (!Number.isInteger(tripId) || tripId <= 0) {
    notFound();
  }

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      bus: true,
      route: {
        include: {
          routeStops: {
            orderBy: { stopOrder: "asc" },
            include: { stop: true },
          },
        },
      },
      tripSeats: {
        include: { seat: true },
        orderBy: {
          seat: { seatNumber: "asc" },
        },
      },
    },
  });

  if (!trip || trip.status !== "SCHEDULED") {
    notFound();
  }

  const stops = trip.route.routeStops;

  const seats = trip.tripSeats.map((item) => ({
    id: item.id,
    seatNumber: item.seat.seatNumber,
    seatType: item.seat.seatType,
    status: item.status,
  }));

  return (
    <main className="page-container trips-page">
      <h1 className="text-3xl font-bold mb-6">
        Вибір місць
      </h1>

      <section className="trip-card mb-6">
        <h2 className="text-xl font-semibold mb-3">
          {trip.route.name}
        </h2>

        <p>
          <strong>Відправлення:</strong>{" "}
          {stops[0]?.stop.city ?? "Не вказано"}
        </p>

        <p>
          <strong>Прибуття:</strong>{" "}
          {stops[stops.length - 1]?.stop.city ?? "Не вказано"}
        </p>

        <p>
          <strong>Дата відправлення:</strong>{" "}
          {trip.departureTime.toLocaleString("uk-UA")}
        </p>

        <p>
          <strong>Автобус:</strong> {trip.bus.name}
        </p>

        <p>
          <strong>Перевізник:</strong> {trip.bus.carrierName}
        </p>

        <p>
          <strong>Вартість одного квитка:</strong>{" "}
          {Number(trip.price).toFixed(2)} грн
        </p>
      </section>

      <SeatSelection
        tripId={trip.id}
        price={Number(trip.price)}
        seats={seats}
      />
    </main>
  );
}