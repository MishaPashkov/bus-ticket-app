"use client";

import { useState } from "react";

type Props = {
  bookingId: number;
};

export default function PaymentButton({ bookingId }: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handlePayment() {
    setLoading(true);
    setMessage("");
    setError(false);

    try {
      const response = await fetch(
        `/api/bookings/${bookingId}/pay`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(true);
        setMessage(data.message || "Помилка оплати");
        return;
      }

      setMessage("Оплату успішно виконано!");
      window.location.reload();
    } catch {
      setError(true);
      setMessage("Не вдалося з'єднатися із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={handlePayment}
        disabled={loading}
        className="primary-button disabled:opacity-50"
      >
        {loading ? "Обробка оплати..." : "Оплатити"}
      </button>

      {message && (
        <p className={`mt-3 ${error ? "text-red-600" : "text-green-600"}`}>
          {message}
        </p>
      )}

      <p className="text-sm text-gray-500 mt-3">
        Демонстраційна оплата. Реальні кошти не списуються.
      </p>
    </div>
  );
}