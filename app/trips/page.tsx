"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type Trip = {
  id: number;
  routeName: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  busName: string;
  carrierName: string;
  availableSeats: number;
};

function getDateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}


export default function TripsPage() {
  const [from, setFrom] = useState("Київ");
  const [to, setTo] = useState("Миколаїв");

  // Дати спочатку порожні
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");

  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  // Обчислюємо дати тільки після завантаження компонента
  useEffect(() => {
    setToday(getDateAfter(0));
    setDate(getDateAfter(2));
  }, []);

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setTrips([]);
    setSearched(true);

    try {
      const params = new URLSearchParams({
        from,
        to,
        date,
      });

      const response = await fetch(`/api/trips?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Помилка пошуку рейсів");
      }

      setTrips(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Не вдалося виконати пошук"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-container trips-page">
      <div className="trips-heading">
        <p className="account-subtitle">BUS TICKET</p>
        <h1>Пошук автобусних рейсів</h1>
        <p>Знайдіть зручний рейс для своєї подорожі.</p>
      </div>

      <form className="trip-search-form" onSubmit={handleSearch}>
        <div className="form-group">
          <label htmlFor="from">Місто відправлення</label>
          <input
            id="from"
            type="text"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="Наприклад, Київ"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="to">Місто прибуття</label>
          <input
            id="to"
            type="text"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Наприклад, Миколаїв"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="date">Дата відправлення</label>
          <input
            id="date"
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="primary-button trip-search-button"
          disabled={loading || !date}
        >
          {loading ? "Шукаємо..." : "Знайти рейси"}
        </button>
      </form>

      <section className="trip-results">
        <h2>Результати пошуку</h2>

        {loading && <p>Завантаження рейсів...</p>}

        {error && <p className="form-message">{error}</p>}

        {!loading && searched && trips.length === 0 && !error && (
          <p className="no-trips">
            На жаль, за вашим запитом рейсів не знайдено.
          </p>
        )}

        {trips.map((trip) => (
          <article className="trip-card" key={trip.id}>
            <div className="trip-card-top">
              <div>
                <span className="trip-label">МАРШРУТ</span>
                <h3>{trip.from} — {trip.to}</h3>
              </div>

              <strong className="trip-price">
                {trip.price.toLocaleString("uk-UA")} грн
              </strong>
            </div>

            <div className="trip-times">
              <div>
                <span>Відправлення</span>
                <strong>{formatDateTime(trip.departureTime)}</strong>
                <small>{trip.from}</small>
              </div>

              <div className="trip-line">
                <span>Автобус</span>
                <div />
              </div>

              <div>
                <span>Прибуття</span>
                <strong>{formatDateTime(trip.arrivalTime)}</strong>
                <small>{trip.to}</small>
              </div>
            </div>

            <div className="trip-card-bottom">
              <div>
                <p>{trip.busName}</p>
                <small>Перевізник: {trip.carrierName}</small>
                <small>Вільних місць: {trip.availableSeats}</small>
              </div>

                <Link
                    href={`/trips/${trip.id}`}
                    className="primary-button inline-block mt-4"
                >
                    Вибрати місця
                </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}