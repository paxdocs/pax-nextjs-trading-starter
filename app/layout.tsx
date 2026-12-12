import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/session";
import "./globals.css";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Prediction Markets";

export const metadata: Metadata = {
  title: siteName,
  description: `${siteName}: trade prediction markets with your PredictAsiaX account.`,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="brand">{siteName}</Link>
          <nav>
            <Link href="/">Markets</Link>
            {session && <Link href="/portfolio">Portfolio</Link>}
            {session ? (
              <form action="/api/disconnect" method="post">
                <button type="submit" className="ghost">Sign out</button>
              </form>
            ) : (
              <a href="/api/connect" className="btn">Connect account</a>
            )}
          </nav>
        </header>
        <main>{children}</main>
        <footer className="foot">
          Markets, orders and balances are provided by PredictAsiaX. Your funds stay in your own PredictAsiaX account.
        </footer>
      </body>
    </html>
  );
}
