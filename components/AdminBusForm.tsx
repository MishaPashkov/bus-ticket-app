
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminBusForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [carrierName, setCarrierName] = useState("");
  const [capacity, setCapacity] = useState("20");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/buses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          number,
          carrierName,
          capacity,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Не вдалося додати автобус");
        return;
      }

      setMessage(
        `Автобус додано. Автоматично створено місць: ${data.seatsCount}.`
      );

      setName("");
      setNumber("");
      setCarrierName("");
      setCapacity("20");

      router.refresh();
    } catch {
      setMessage("Помилка з'єднання із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="admin-form-card">
      <h2 className="text-2xl font-bold mb-2">Додати автобус</h2>

      <p className="text-gray-500 mb-6">
        Заповніть характеристики нового автобуса.
      </p>

      <form onSubmit={handleSubmit} className="admin-trip-form">
        <label>
          Назва та модель автобуса
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Наприклад, Mercedes-Benz Tourismo"
            minLength={2}
            maxLength={100}
            required
          />
        </label>

        <label>
          Державний номер
          <input
            type="text"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Наприклад, AA1234XX"
            minLength={3}
            maxLength={20}
            required
          />
        </label>

        <label>
          Назва перевізника
          <input
            type="text"
            value={carrierName}
            onChange={(e) => setCarrierName(e.target.value)}
            placeholder="Наприклад, BusTicket Transport"
            minLength={2}
            maxLength={100}
            required
          />
        </label>

        <label>
          Кількість пасажирських місць
          <input
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            min="1"
            max="100"
            step="1"
            required
          />
        </label>

        <button
          type="submit"
          className="primary-button"
          disabled={loading}
        >
          {loading ? "Додавання..." : "Додати автобус"}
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
