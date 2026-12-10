
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-about">
          <Link href="/" className="footer-logo">
            🚌 BusTicket
          </Link>

          <p>
            Зручний пошук, бронювання та купівля квитків
            на міжміські автобусні рейси.
          </p>
        </div>

        <div className="footer-links">
          <h3>Навігація</h3>
          <Link href="/">Головна</Link>
          <Link href="/trips">Пошук рейсів</Link>
          <Link href="/bookings">Мої бронювання</Link>
          <Link href="/account">Особистий кабінет</Link>
        </div>

        <div className="footer-contact">
          <h3>Інформація</h3>
          <p>BusTicket — сервіс автобусних квитків</p>
          <p>Демонстраційний вебзастосунок</p>
        </div>
      </div>

      <div className="footer-bottom">
        © 2026 BusTicket. Усі права захищені.
      </div>
    </footer>
  );
}
