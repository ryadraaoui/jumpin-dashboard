import type { Metadata } from "next";
import Link from "next/link";
import "../globals.css";

export const metadata: Metadata = {
  title: "Admissions — Back-office",
  robots: { index: false, follow: false },
};

/** Separate root layout: the back-office never ships the public navbar. Protected by middleware (Basic auth). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh bg-surface-2">
        <header className="border-b border-line bg-white">
          <div className="container-site flex h-16 items-center justify-between">
            <Link href="/admin" className="font-serif text-xl text-navy">
              Sherbrooke · Admissions
            </Link>
            <Link href="/" className="text-sm text-muted hover:text-navy">
              Voir le site
            </Link>
          </div>
        </header>
        <main className="container-site py-10">{children}</main>
      </body>
    </html>
  );
}
