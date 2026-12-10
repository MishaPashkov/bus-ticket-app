
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminTripCancelButton({
  tripId,
  disabled = false,
}: {
  tripId: number;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function cancelTrip() {
    const confirmed = window.confirm(
      "Ви дійсно хочете скасувати цей рейс? Усі бронювання та квитки також будуть скасовані."
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/trips/${tripId}/cancel`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Не вдалося скасувати рейс");
        return;
      }

      alert(data.message);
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
      className="admin-cancel-button"
      onClick={cancelTrip}
      disabled={disabled || loading}
    >
      {loading ? "Скасування..." : "Скасувати рейс"}
    </button>
  );
}
