"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type RouteOption = {
  id: number;
  name: string;
};

type BusOption = {
  id: number;
  name: string;
  number: string;
  capacity: number;
};

type Props = {
  routes: RouteOption[];
  buses: BusOption[];
};

export default function AdminTripForm({ routes, buses }: Props) {
  const router = useRouter();

  const [routeId, setRouteId] = useState("");
  const [busId, setBusId] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [price, setPrice] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          routeId,
          busId,
          departureTime,
          arrivalTime,
          price,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Не вдалося створити рейс");
        return;
      }

      setMessage(
        `Рейс №${data.tripId} створено. Додано місць: ${data.seatsCount}.`
      );

      setRouteId("");
      setBusId("");
      setDepartureTime("");
      setArrivalTime("");
      setPrice("");

      router.refresh();
    } catch {
      setMessage("Помилка з'єднання із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="admin-form-card">
      <h2 className="text-2xl font-bold mb-2">Додати новий рейс</h2>

      <p className="text-gray-500 mb-6">
        Заповніть інформацію про майбутній автобусний рейс.
      </p>

      <form onSubmit={handleSubmit} className="admin-trip-form">
        <label>
          Маршрут
          <select
            value={routeId}
            onChange={(e) => setRouteId(e.target.value)}
            required
          >
            <option value="">Виберіть маршрут</option>

            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Автобус
          <select
            value={busId}
            onChange={(e) => setBusId(e.target.value)}
            required
          >
            <option value="">Виберіть автобус</option>

            {buses.map((bus) => (
              <option key={bus.id} value={bus.id}>
                {bus.name} ({bus.number}) — {bus.capacity} місць
              </option>
            ))}
          </select>
        </label>

        <label>
          Дата та час відправлення
          <input
            type="datetime-local"
            value={departureTime}
            onChange={(e) => setDepartureTime(e.target.value)}
            required
          />
        </label>

        <label>
          Дата та час прибуття
          <input
            type="datetime-local"
            value={arrivalTime}
            onChange={(e) => setArrivalTime(e.target.value)}
            required
          />
        </label>

        <label>
          Вартість квитка (грн)
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Наприклад, 650"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </label>

        <button
          type="submit"
          className="primary-button"
          disabled={loading || routes.length === 0 || buses.length === 0}
        >
          {loading ? "Створення..." : "Створити рейс"}
        </button>

        {message && (
          <p className="admin-form-message" role="status">
            {message}
          </p>
        )}

        {routes.length === 0 && (
          <p className="text-red-600">
            Спочатку потрібно створити хоча б один маршрут.
          </p>
        )}

        {buses.length === 0 && (
          <p className="text-red-600">
            Спочатку потрібно додати автобус із місцями.
          </p>
        )}
      </form>
    </section>
  );
}