
import Link from "next/link";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export default async function Header() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  let user: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null = null;

  if (token) {
    const payload = await verifyToken(token);

    if (payload && typeof payload.id === "number") {
      user = await prisma.user.findUnique({
        where: { id: payload.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });
    }
  }

  return (
    <header className="site-header">
      <div className="header-container">
        <Link href="/" className="header-logo">
          🚌 BusTicket
        </Link>

        <nav className="header-nav">
          <Link href="/">Головна</Link>
          <Link href="/trips">Рейси</Link>

          {user ? (
            <>
              <Link href="/bookings">Мої бронювання</Link>
              <Link href="/account">Мій кабінет</Link>

              {user.role === "ADMIN" && (
                <Link href="/admin">Адмін-панель</Link>
              )}
            </>
          ) : null}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <span className="header-user">
                Вітаємо, {user.name}!
              </span>

              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="header-login">
                Увійти
              </Link>

              <Link href="/register" className="header-register">
                Реєстрація
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
