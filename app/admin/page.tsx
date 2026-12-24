import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, House, LibraryBig, LogOut, PenLine } from "lucide-react";
import { adminSignInPath, getPublicationAdminSession } from "@/lib/publication-auth";
import { getPublications, localPublications } from "@/lib/publication-store";
import { Editor } from "./Editor";
import { Library } from "./Library";
import { Overview } from "./Overview";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Yayın Paneli", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ view?: string; edit?: string; saved?: string }> }) {
  await connection();
  const token = await getPublicationAdminSession();
  if (!token) redirect(adminSignInPath);

  const params = await searchParams;
  const entries = await getPublications("admin", token).catch(() => null);
  const entry = entries?.find(({ id }) => id === params.edit) ?? null;
  const missingEntry = Boolean(params.edit && !entry);
  const showEditor = Boolean(entry || (!params.edit && params.view === "new"));
  const showLibrary = !showEditor && (params.view === "library" || missingEntry);
  const activeView = showEditor ? null : showLibrary ? "library" : "overview";
  const library = entries?.map(({ id, title, kind, listed, featured, listedOrder, featuredOrder, topics, publishedAt }) => ({
    id, title, kind, listed, featured, listedOrder, featuredOrder, topics, publishedAt,
  })) ?? [];

  return (
    <div className="min-h-dvh bg-bg md:grid md:grid-cols-[13.5rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b bg-panel-2 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 md:block md:px-5 md:pt-7">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent/35 bg-accent-soft text-accent"><PenLine size={19} aria-hidden /></span>
            <span className="text-sm font-bold leading-tight md:max-w-26">Cakirov Yayın Paneli</span>
          </Link>
        </div>
        <nav aria-label="Yönetim paneli" className="flex flex-wrap gap-1 px-4 py-3 md:mt-8 md:grid md:py-0">
          <Link href="/admin" aria-current={activeView === "overview" ? "page" : undefined} className="flex min-h-10 items-center gap-2.5 rounded-lg border-l-2 border-transparent px-3 text-sm font-semibold text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary aria-[current=page]:border-accent aria-[current=page]:bg-bg-elevated aria-[current=page]:text-text-primary"><House size={17} className="shrink-0" aria-hidden /> Genel bakış</Link>
          <Link href="/admin?view=library" aria-current={activeView === "library" ? "page" : undefined} className="flex min-h-10 items-center gap-2.5 rounded-lg border-l-2 border-transparent px-3 text-sm font-semibold text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary aria-[current=page]:border-accent aria-[current=page]:bg-bg-elevated aria-[current=page]:text-text-primary"><LibraryBig size={17} className="shrink-0" aria-hidden /> İçerik arşivi</Link>
        </nav>
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t px-4 py-3 text-sm text-text-secondary md:mx-5 md:mt-auto md:grid md:px-0 md:py-5">
          <Link href="/" target="_blank" rel="noopener" className="inline-flex items-center gap-2 hover:text-text-primary"><ArrowUpRight size={16} aria-hidden /> Siteyi aç</Link>
          {!localPublications && <form action={signOut}><button className="inline-flex items-center gap-2 hover:text-text-primary"><LogOut size={16} aria-hidden /> Çıkış yap</button></form>}
        </div>
      </aside>

      <main id="main-content" className={`mx-auto w-full min-w-0 px-4 py-7 sm:px-7 md:py-10 ${showEditor ? "max-w-[90rem]" : "max-w-6xl"}`}>
        {!entries ? <p role="alert" className="rounded-xl border border-danger/40 p-4 text-sm text-danger">İçerik arşivi yüklenemedi. Sayfayı yenileyip tekrar dene.</p> : (
          <>
            {missingEntry && <p role="alert" className="mb-4 rounded-xl border border-danger/40 p-4 text-sm text-danger">Bu içerik bulunamadı. Arşivden bir içerik seçebilirsin.</p>}
            {showLibrary && <Library entries={library} />}
            {showEditor && <>
              {params.saved && entry && <p role="status" className="mb-4 rounded-xl border border-secondary/35 bg-secondary-soft px-4 py-3 text-sm">{entry.publishedAt ? "İçerik yayımlandı." : "Taslak kaydedildi."}</p>}
              <Editor key={entry ? `${entry.id}:${entry.updatedAt}` : "new"} entry={entry} placements={library.filter(({ publishedAt }) => publishedAt)} />
            </>}
            {activeView === "overview" && <Overview entries={library} />}
          </>
        )}
      </main>
    </div>
  );
}
