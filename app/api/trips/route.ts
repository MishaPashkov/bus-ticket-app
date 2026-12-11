import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { connection } from "next/server";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const searchParams = request.nextUrl.searchParams;

    const from = searchParams.get("from")?.trim();
    const to = searchParams.get("to")?.trim();
    const date = searchParams.get("date");

    if (!from || !to || !date) {
      return NextResponse.json(
        { message: "Вкажіть міста та дату поїздки" },
        { status: 400 }
      );
    }

    if (from.toLowerCase() === to.toLowerCase()) {
      return NextResponse.json(
        { message: "Міста відправлення та прибуття мають відрізнятися" },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { message: "Некоректна дата" },
        { status: 400 }
      );
    }

    const startDate = new Date(`${date}T00:00:00`);
    const endDate = new Date(`${date}T23:59:59.999`);

    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { message: "Некоректна дата" },
        { status: 400 }
      );
    }

    const trips = await prisma.trip.findMany({
      where: {
        status: "SCHEDULED",
        departureTime: {
          gte: startDate,
          lte: endDate,
        },
      },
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
        tripSeats: {
          where: {
            status: "AVAILABLE",
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        departureTime: "asc",
      },
    });

    const filteredTrips = trips.filter((trip) => {
      const stops = trip.route.routeStops;

      const departureStop = stops.find(
        (item) =>
          item.stop.city.toLowerCase() === from.toLowerCase()
      );

      const arrivalStop = stops.find(
        (item) =>
          item.stop.city.toLowerCase() === to.toLowerCase()
      );

      return (
        departureStop !== undefined &&
        arrivalStop !== undefined &&
        departureStop.stopOrder < arrivalStop.stopOrder
      );
    });

    const result = filteredTrips.map((trip) => {
      const stops = trip.route.routeStops;

      const departureStop = stops.find(
        (item) =>
          item.stop.city.toLowerCase() === from.toLowerCase()
      );

      const arrivalStop = stops.find(
        (item) =>
          item.stop.city.toLowerCase() === to.toLowerCase()
      );

      return {
        id: trip.id,
        routeName: trip.route.name,
        from: departureStop!.stop.city,
        to: arrivalStop!.stop.city,
        departureTime: trip.departureTime,
        arrivalTime: trip.arrivalTime,
        price: Number(trip.price),
        busName: trip.bus.name,
        carrierName: trip.bus.carrierName,
        availableSeats: trip.tripSeats.length,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Trips search error:", error);

    return NextResponse.json(
      { message: "Не вдалося отримати список рейсів" },
      { status: 500 }
    );
  }
}