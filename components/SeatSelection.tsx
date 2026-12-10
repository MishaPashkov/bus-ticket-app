"use client";

import { useState } from "react";
import Link from "next/link";

type Seat = {
  id: number;
  seatNumber: number;
  seatType: string;
  status: string;
};

type Props = {
  tripId: number;
  price: number;
  seats: Seat[];
};

export default function SeatSelection({
  tripId,
  price,
  seats,
}: Props) {
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function toggleSeat(seat: Seat) {
    if (seat.status !== "AVAILABLE" || loading) {
      return;
    }

    setSelectedSeats((current) =>
      current.includes(seat.id)
        ? current.filter((id) => id !== seat.id)
        : [...current, seat.id]
    );
  }

  async function bookSeats() {
    if (selectedSeats.length === 0) {
      setError(true);
      setMessage("Спочатку виберіть місця");
      return;
    }

    setLoading(true);
    setMessage("");
    setError(false);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tripId,
          seatIds: selectedSeats,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setMessage("Для бронювання потрібно увійти в акаунт.");
        } else {
          setMessage(data.message || "Не вдалося забронювати місця");
        }

        setError(true);
        return;
      }

      window.location.href = `/bookings/${data.bookingId}`;
    } catch {
      setError(true);
      setMessage("Помилка з'єднання із сервером");
    } finally {
      setLoading(false);
    }
  }

  const totalPrice = selectedSeats.length * price;

  return (
    <section className="trip-card">
      <h2 className="text-xl font-semibold mb-4">
        Схема місць автобуса
      </h2>

      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        <span>🟩 Вільне місце</span>
        <span>🟦 Вибране місце</span>
        <span>⬜ Зайняте місце</span>
      </div>

      <div className="max-w-md mx-auto border rounded-2xl p-5 bg-gray-50">
        <div className="text-center border-b pb-4 mb-5 text-gray-500">
          Водій
        </div>

        <div className="grid grid-cols-4 gap-3">
          {seats.map((seat) => {
            const selected = selectedSeats.includes(seat.id);
            const available = seat.status === "AVAILABLE";

            let color = "bg-gray-300 text-gray-500";

            if (selected) {
              color = "bg-blue-600 text-white";
            } else if (available) {
              color = "bg-green-500 text-white hover:bg-green-600";
            }

            return (
              <button
                key={seat.id}
                type="button"
                disabled={!available || loading}
                onClick={() => toggleSeat(seat)}
                className={`h-12 rounded-lg font-semibold transition ${color} disabled:cursor-not-allowed`}
                title={
                  available
                    ? `Місце ${seat.seatNumber}`
                    : `Місце ${seat.seatNumber} зайняте`
                }
              >
                {seat.seatNumber}
              </button>
            );
          })}
        </div>

        <p className="text-center text-sm text-gray-500 mt-5">
          Передня частина автобуса
        </p>
      </div>

      <div className="mt-6 border-t pt-5">
        <p className="mb-2">
          Вибрані місця:{" "}
          <strong>
            {seats
              .filter((seat) => selectedSeats.includes(seat.id))
              .map((seat) => seat.seatNumber)
              .join(", ") || "не вибрано"}
          </strong>
        </p>

        <p className="mb-4 text-lg">
          Загальна вартість:{" "}
          <strong>{totalPrice.toFixed(2)} грн</strong>
        </p>

        {message && (
          <p
            className={`mb-4 ${
              error ? "text-red-600" : "text-green-600"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="button"
          onClick={bookSeats}
          disabled={loading || selectedSeats.length === 0}
          className="primary-button disabled:opacity-50"
        >
          {loading ? "Бронювання..." : "Забронювати місця"}
        </button>

        <p className="text-sm text-gray-500 mt-3">
          Після бронювання місця утримуються протягом 15 хвилин.
        </p>

        <Link href="/trips" className="block mt-4 text-blue-600">
          ← Повернутися до пошуку рейсів
        </Link>
      </div>
    </section>
  );
}