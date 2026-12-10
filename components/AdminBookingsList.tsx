"use client";

import { useState } from "react";
import AdminBookingCancelButton from "@/components/AdminBookingCancelButton";

type Booking = {
  id: number;
  userName: string;
  userEmail: string;
  routeName: string;
  busName: string;
  departureTime: string;
  createdAt: string;
  totalAmount: string;
  status: string;
  seats: number[];
  payments: {
    id: number;
    amount: string;
    method: string;
    status: string;
    transactionId: string | null;
  }[];
  tickets: string[];
};

type Props = {
  bookings: Booking[];
};

const bookingStatusLabels: Record<string, string> = {
  PENDING: "Очікує оплати",
  CONFIRMED: "Підтверджене",
  CANCELLED: "Скасоване",
  EXPIRED: "Прострочене",
};

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Очікує оплати",
  SUCCESS: "Успішна",
  FAILED: "Неуспішна",
  REFUNDED: "Повернено",
};

const paymentMethodLabels: Record<string, string> = {
  CARD: "Банківська картка",
  CASH: "Готівка",
};

export default function AdminBookingsList({ bookings }: Props) {
  const [filter, setFilter] = useState("ALL");

  const filteredBookings =
    filter === "ALL"
      ? bookings
      : bookings.filter((booking) => booking.status === filter);

  return (
    <section>
      <div className="admin-booking-filters">
        <button
          className={filter === "ALL" ? "active" : ""}
          onClick={() => setFilter("ALL")}
        >
          Усі ({bookings.length})
        </button>

        <button
          className={filter === "PENDING" ? "active" : ""}
          onClick={() => setFilter("PENDING")}
        >
          Очікують
        </button>

        <button
          className={filter === "CONFIRMED" ? "active" : ""}
          onClick={() => setFilter("CONFIRMED")}
        >
          Підтверджені
        </button>

        <button
          className={filter === "CANCELLED" ? "active" : ""}
          onClick={() => setFilter("CANCELLED")}
        >
          Скасовані
        </button>

        <button
          className={filter === "EXPIRED" ? "active" : ""}
          onClick={() => setFilter("EXPIRED")}
        >
          Прострочені
        </button>
      </div>

      <p className="admin-bookings-count">
        Знайдено бронювань: {filteredBookings.length}
      </p>

      {filteredBookings.length === 0 ? (
        <div className="admin-empty">
          Бронювань із таким статусом немає.
        </div>
      ) : (
        <div className="admin-bookings-list">
          {filteredBookings.map((booking) => (
            <article className="admin-booking-card" key={booking.id}>
              <div className="admin-booking-header">
                <div>
                  <span className="admin-trip-id">
                    Замовлення №{booking.id}
                  </span>
                  <h2>{booking.routeName}</h2>
                </div>

                <span
                  className={`admin-booking-status ${booking.status.toLowerCase()}`}
                >
                  {bookingStatusLabels[booking.status] ?? booking.status}
                </span>
              </div>

              <div className="admin-booking-grid">
                <div>
                  <span>Пасажир</span>
                  <strong>{booking.userName}</strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>{booking.userEmail}</strong>
                </div>

                <div>
                  <span>Автобус</span>
                  <strong>{booking.busName}</strong>
                </div>

                <div>
                  <span>Відправлення</span>
                  <strong>
                    {new Date(booking.departureTime).toLocaleString("uk-UA")}
                  </strong>
                </div>

                <div>
                  <span>Дата замовлення</span>
                  <strong>
                    {new Date(booking.createdAt).toLocaleString("uk-UA")}
                  </strong>
                </div>

                <div>
                  <span>Місця</span>
                  <strong>
                    {booking.seats.length > 0
                      ? booking.seats.join(", ")
                      : "Не вказано"}
                  </strong>
                </div>

                <div>
                  <span>Загальна сума</span>
                  <strong>{booking.totalAmount} грн</strong>
                </div>
              </div>

              <div className="admin-booking-payments">
                <h3>Інформація про оплату</h3>

                {booking.payments.length === 0 ? (
                  <p>Оплату ще не здійснено.</p>
                ) : (
                  booking.payments.map((payment) => (
                    <div className="admin-payment-row" key={payment.id}>
                      <div>
                        <strong>{payment.amount} грн</strong>
                        <span>
                          {paymentMethodLabels[payment.method] ??
                            payment.method}
                        </span>
                      </div>

                      <span
                        className={`admin-payment-status ${payment.status.toLowerCase()}`}
                      >
                        {paymentStatusLabels[payment.status] ??
                          payment.status}
                      </span>

                      {payment.transactionId && (
                        <span className="admin-transaction-id">
                          {payment.transactionId}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>

              {booking.tickets.length > 0 && (
                <div className="admin-booking-tickets">
                  <h3>Електронні квитки</h3>

                  {booking.tickets.map((ticket) => (
                    <span key={ticket}>{ticket}</span>
                  ))}
                </div>
              )}

              {booking.status === "PENDING" && (
                <div className="admin-booking-actions">
                  <AdminBookingCancelButton bookingId={booking.id} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
