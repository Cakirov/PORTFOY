import Link from "next/link";
import { ArrowRight, ChevronRight, FileText, Play, Plus } from "lucide-react";
import type { PlacementEntry } from "@/lib/publications";

export function Overview({ entries }: { entries: PlacementEntry[] }) {
  const draft = entries.find((entry) => !entry.publishedAt);
  const recent = entries.filter(({ id }) => id !== draft?.id).slice(0, 5);
  const DraftIcon = draft?.kind === "video" ? Play : FileText;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Genel bakış</h1>
        <Link href="/admin?view=new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-text-inverse transition-colors hover:bg-accent-strong"><Plus size={18} aria-hidden /> Yeni içerik</Link>
      </div>

      {draft && <section aria-labelledby="draft-heading">
        <h2 id="draft-heading" className="mb-3 font-display text-2xl font-bold">Kaldığın yer</h2>
        <Link href={`/admin?edit=${draft.id}`} className="flex items-center gap-3 rounded-xl border border-border-strong/55 bg-bg-elevated p-4 transition-colors hover:border-accent sm:gap-4 sm:p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-panel-2 text-secondary"><DraftIcon size={20} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-base font-semibold">{draft.title || "Başlıksız taslak"}</span>
            <span className="mt-1 inline-flex rounded-full border bg-panel-2 px-2.5 py-0.5 text-xs font-medium text-text-secondary">Taslak</span>
          </span>
          <span className="flex shrink-0 items-center gap-2 text-sm font-semibold text-secondary"><span className="sr-only sm:not-sr-only">Düzenlemeye devam et</span><ArrowRight size={18} aria-hidden /></span>
        </Link>
      </section>}

      <section aria-labelledby="recent-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-heading" className="font-display text-2xl font-bold">Son içerikler</h2>
          {recent.length > 0 && <Link href="/admin?view=library" className="text-sm font-medium text-secondary hover:underline">Tüm içerikler</Link>}
        </div>
        {recent.length ? <ul className="space-y-2">
          {recent.map((entry) => {
            const Icon = entry.kind === "video" ? Play : FileText;
            return <li key={entry.id}>
              <Link href={`/admin?edit=${entry.id}`} className="flex items-center gap-3 rounded-xl border bg-panel-2 px-3 py-3.5 transition-colors hover:border-accent sm:gap-4 sm:px-5">
                <Icon size={19} className="shrink-0 text-text-secondary" aria-hidden />
                <span className="min-w-0 flex-1 break-words text-sm font-semibold sm:text-base">{entry.title || "Başlıksız taslak"}</span>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold sm:px-2.5 ${entry.publishedAt ? "border-secondary/25 bg-secondary-soft text-secondary" : "bg-bg-elevated text-text-secondary"}`}>{entry.publishedAt ? "Yayında" : "Taslak"}</span>
                <ChevronRight size={16} className="hidden shrink-0 text-text-secondary sm:block" aria-hidden />
              </Link>
            </li>;
          })}
        </ul> : <p className="rounded-xl border bg-panel-2 p-4 text-sm text-text-secondary">{draft ? "Henüz başka içerik yok." : "Henüz içerik yok."}</p>}
      </section>
    </div>
  );
}
