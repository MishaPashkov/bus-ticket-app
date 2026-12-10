
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminBookingCancelButton({
  bookingId,
}: {
  bookingId: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function cancelBooking() {
    const confirmed = window.confirm(
      "Скасувати це бронювання? Зарезервовані місця будуть звільнені."
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/bookings/${bookingId}/cancel`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Не вдалося скасувати бронювання");
        return;
      }

      alert(
        `${data.message}. Звільнено місць: ${data.releasedSeats}`
      );

      router.refresh();
    } catch {
      alert("Помилка з'єднання із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className="admin-booking-cancel-button"
      onClick={cancelBooking}
      disabled={loading}
    >
      {loading ? "Скасування..." : "Скасувати бронювання"}
    </button>
  );
}
