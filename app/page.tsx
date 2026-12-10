
import Link from "next/link";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const instant = false;

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  let isLoggedIn = false;

  if (token) {
    const payload = await verifyToken(token);

    if (payload && typeof payload.id === "number") {
      const user = await prisma.user.findUnique({
        where: { id: payload.id },
        select: { id: true },
      });

      isLoggedIn = !!user;
    }
  }

  return (
    <>
      <main>
        <section className="page-container hero">
          <h1>Подорожуйте Україною з BusTicket</h1>

          <p>
            Знаходьте міжміські автобусні рейси, обирайте зручні місця
            та бронюйте квитки онлайн у декілька натискань.
          </p>

          <div className="hero-actions">
            {isLoggedIn ? (
              <Link href="/trips" className="primary-button">
                Шукати рейси
              </Link>
            ) : (
              <>
                <Link href="/register" className="primary-button">
                  Почати користуватися
                </Link>

                <Link href="/login" className="secondary-button">
                  Увійти в акаунт
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="page-container features">
          <article className="feature-card">
            <h2>Зручний пошук</h2>
            <p>
              Знаходьте потрібні маршрути та переглядайте доступні рейси.
            </p>
          </article>

          <article className="feature-card">
            <h2>Вибір місць</h2>
            <p>
              Обирайте вільні місця в автобусі перед оформленням бронювання.
            </p>
          </article>

          <article className="feature-card">
            <h2>Електронні квитки</h2>
            <p>
              Отримуйте інформацію про заброньовані квитки в особистому кабінеті.
            </p>
          </article>
        </section>
      </main>
    </>
  );
}
