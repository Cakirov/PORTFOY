"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, FileText, LibraryBig, Play, Plus, Search } from "lucide-react";
import type { PlacementEntry } from "@/lib/publications";

type LibraryEntry = PlacementEntry & { topics: string[] };

const filters = [
  { id: "all", label: "Tümü" },
  { id: "published", label: "Yayında" },
  { id: "draft", label: "Taslak" },
] as const;

export function Library({ entries }: { entries: LibraryEntry[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const published = entries.filter((entry) => entry.publishedAt).length;
  const counts = { all: entries.length, published, draft: entries.length - published };
  const search = query.trim().toLocaleLowerCase("tr");
  const visibleEntries = entries.filter((entry) => {
    const status = entry.publishedAt ? "published" : "draft";
    return (filter === "all" || filter === status)
      && [entry.title || "Başlıksız taslak", ...entry.topics].some((value) => value.toLocaleLowerCase("tr").includes(search));
  });

  return (
    <section aria-labelledby="library-heading" className="min-w-0 rounded-2xl border bg-panel-2">
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h1 id="library-heading" className="flex items-center gap-2 font-display text-3xl font-bold"><LibraryBig size={21} className="text-text-secondary" aria-hidden /> İçerik arşivi</h1>
          <Link href="/admin?view=new" aria-label="Yeni içerik oluştur" className="grid size-9 place-items-center rounded-lg border bg-bg text-accent transition hover:border-accent"><Plus size={17} aria-hidden /></Link>
        </div>
        <label className="flex items-center gap-2 rounded-lg border bg-bg px-3 focus-within:border-accent">
          <Search size={15} className="shrink-0 text-text-secondary" aria-hidden />
          <input type="search" aria-label="İçerik ara" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Başlık veya konu ara" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-text-secondary" />
        </label>
        <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="İçerik durumu">
          {filters.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className="rounded-md px-2 py-1.5 text-xs text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary aria-pressed:bg-bg-elevated aria-pressed:font-semibold aria-pressed:text-text-primary">
              {label} <span className="tabular-nums">{counts[id]}</span>
            </button>
          ))}
        </div>
      </div>
      {visibleEntries.length ? (
        <ul className="space-y-1 border-t p-2 sm:p-4">
          {visibleEntries.map((entry) => {
            const Icon = entry.kind === "video" ? Play : FileText;
            const locations = [entry.featured && "Ana Sayfa", entry.listed && "Yayınlar"].filter(Boolean);
            return (
              <li key={entry.id}>
                <Link href={`/admin?edit=${entry.id}`} className="flex items-start gap-2.5 rounded-lg border border-transparent px-3 py-3 transition hover:bg-bg-elevated">
                  <Icon size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{entry.title || "Başlıksız taslak"}</span>
                    <span className="mt-0.5 block text-xs text-text-secondary">{entry.publishedAt ? locations.join(" · ") || "Yayında" : "Taslak"}</span>
                  </span>
                  <ChevronRight size={14} className="mt-0.5 shrink-0 text-text-secondary" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p className="border-t px-4 py-5 text-sm text-text-secondary" role="status">{entries.length ? "Aramana uyan içerik yok." : "Kaydedilmiş içerik yok."}</p>}
    </section>
  );
}
