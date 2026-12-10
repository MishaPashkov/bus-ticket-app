"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Помилка авторизації");
        return;
      }

      router.push("/account");
      router.refresh();
    } catch {
      setMessage("Не вдалося з'єднатися із сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-container">
      <div className="auth-card">
        <h1>Вхід до акаунта</h1>

        <p className="auth-description">
          Увійдіть, щоб продовжити користуватися BusTicket.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Електронна пошта</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Пароль</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введіть пароль"
              required
            />
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? "Вхід..." : "Увійти"}
          </button>

          {message && <p className="form-message">{message}</p>}
        </form>

        <p className="auth-footer">
          Ще немає акаунта? <Link href="/register">Зареєструватися</Link>
        </p>
      </div>
    </main>
  );
}