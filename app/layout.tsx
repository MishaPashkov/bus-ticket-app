import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "BusTicket — автобусні квитки",
  description: "Онлайн-пошук та бронювання квитків на міжміські автобуси",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk">
      <body>
        <Suspense
          fallback={
            <header className="site-header">
              <div className="header-container">
                <span className="header-logo">🚌 BusTicket</span>
              </div>
            </header>
          }
        >
          <Header />
        </Suspense>
          <div className="site-main">
            {children}
          </div>  
        <Footer />
      </body>
    </html>
  );
}