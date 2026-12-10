
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminRouteForm() {
  const router = useRouter();

  const [stopsText, setStopsText] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const stops = stopsText
    .split("\n")
    .map((stop) => stop.trim())
    .filter((stop) => stop.length > 0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/routes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          stops,
          description,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Не вдалося створити маршрут");
        return;
      }

      setMessage(
        `Маршрут "${data.routeName}" створено. Кількість зупинок: ${data.stopsCount}.`
      );

      setStopsText("");
      setDescription("");

      router.refresh();
    } catch {
      setMessage("Помилка з'єднання із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="admin-form-card">
      <h2 className="text-2xl font-bold mb-2">Додати маршрут</h2>

      <p className="text-gray-500 mb-6">
        Введіть назви зупинок у порядку їх проходження.
      </p>

      <form onSubmit={handleSubmit} className="admin-route-form">
        <label>
          Зупинки маршруту
          <textarea
            value={stopsText}
            onChange={(e) => setStopsText(e.target.value)}
            placeholder={"Київ\nУмань\nОдеса\nМиколаїв"}
            rows={6}
            required
          />
        </label>

        <p className="admin-route-hint">
          Кожну зупинку вводьте з нового рядка. Потрібно щонайменше дві
          різні зупинки.
        </p>

        <div className="admin-route-preview">
          <span>Попередній перегляд:</span>
          <strong>
            {stops.length >= 2
              ? stops.join(" → ")
              : "Введіть щонайменше дві зупинки"}
          </strong>
          <span>Кількість зупинок: {stops.length}</span>
        </div>

        <label>
          Опис маршруту (необов'язково)
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Додаткова інформація про маршрут"
            rows={3}
            maxLength={500}
          />
        </label>

        <button
          type="submit"
          className="primary-button"
          disabled={loading || stops.length < 2}
        >
          {loading ? "Створення..." : "Створити маршрут"}
        </button>

        {message && (
          <p className="admin-form-message" role="status">
            {message}
          </p>
        )}
      </form>
    </section>
  );
}
