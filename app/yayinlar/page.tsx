import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PublicationsGrid } from "@/components/Publications";
import { getPublications } from "@/lib/publication-store";

export const metadata: Metadata = { title: "Yayınlar", alternates: { canonical: "/yayinlar" } };

export default async function PublicationsPage() {
  await connection();
  const entries = await getPublications("listed");
  return (
    <main id="main-content" className="mx-auto max-w-6xl px-5 py-10 sm:px-10 sm:py-16">
      <Link href="/" className="text-sm font-semibold text-accent">← Ana sayfa</Link>
      <h1 className="mb-7 mt-4 font-display text-5xl font-bold">Yayınlar</h1>
      {entries.length ? <PublicationsGrid entries={entries} />
        : <p className="text-text-secondary">Henüz yayımlanmış içerik yok.</p>}
    </main>
  );
}
