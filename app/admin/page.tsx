import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, LogOut, PenLine } from "lucide-react";
import { adminSignInPath, getPublicationAdminSession } from "@/lib/publication-auth";
import { getPublications, localPublications } from "@/lib/publication-store";
import { Editor } from "./Editor";
import { Library } from "./Library";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Yayın Paneli", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  await connection();
  const token = await getPublicationAdminSession();
  if (!token) redirect(adminSignInPath);
  const params = await searchParams;
  const entries = await getPublications("admin", token).catch(() => null);
  const entry = entries?.find(({ id }) => id === params.edit) ?? null;
  const library = entries?.map(({ id, title, kind, listed, featured, listedOrder, featuredOrder, topics, publishedAt }) => ({
    id, title, kind, listed, featured, listedOrder, featuredOrder, topics, publishedAt,
  })) ?? [];

  return (
    <div className="min-h-screen bg-bg bg-[radial-gradient(ellipse_at_top_right,var(--panel-2),transparent_55%)]">
      <header className="border-b bg-panel-2/75">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-4 sm:px-7">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl border border-accent/45 bg-accent-soft text-accent"><PenLine size={19} aria-hidden /></span>
            <span className="font-display text-xl font-bold">Cakirov Yayın Paneli</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-text-secondary hover:text-text-primary">Siteyi aç <ArrowUpRight size={15} aria-hidden /></Link>
            {!localPublications && <form action={signOut}><button className="inline-flex items-center gap-1.5 text-text-secondary hover:text-text-primary"><LogOut size={15} aria-hidden /> Çıkış yap</button></form>}
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-[100rem] px-4 pb-12 pt-6 sm:px-7 sm:pt-8">
        {!entries ? <p role="alert" className="rounded-xl border border-danger/40 p-4 text-sm text-danger">İçerik arşivi yüklenemedi. Sayfayı yenileyip tekrar dene.</p> : (
          <div className="grid items-start gap-5 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[15.5rem_minmax(0,1fr)]">
            <div className="min-w-0 lg:col-start-2 lg:row-start-1">
              {params.edit && !entry && <p role="alert" className="mb-4 rounded-xl border border-danger/40 p-4 text-sm text-danger">Bu içerik bulunamadı. Arşivden bir içerik seçebilirsin.</p>}
              {params.saved && entry && <p role="status" className="mb-4 rounded-xl border border-secondary/35 bg-secondary-soft px-4 py-3 text-sm">{entry.publishedAt ? "İçerik yayımlandı." : "Taslak kaydedildi."}</p>}
              <Editor key={entry ? `${entry.id}:${entry.updatedAt}` : "new"} entry={entry} placements={library.filter(({ publishedAt }) => publishedAt)} />
            </div>
            <div className="min-w-0 self-stretch lg:col-start-1 lg:row-start-1"><Library entries={library} currentId={entry?.id} /></div>
          </div>
        )}
      </main>
    </div>
  );
}
