import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Plus } from "lucide-react";
import { adminConfigured, isPublicationAdmin } from "@/lib/publication-auth";
import { getPublications, localPublications } from "@/lib/publication-store";
import { Editor } from "./Editor";
import { signIn, signOut } from "./actions";

export const metadata: Metadata = { title: "Cakirov Yayın Paneli", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ edit?: string; login?: string; saved?: string }> }) {
  await connection();
  const params = await searchParams;
  const authenticated = await isPublicationAdmin();
  const entries = authenticated ? await getPublications("admin").catch(() => null) : [];
  const entry = entries?.find(({ id }) => id === params.edit) ?? null;

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b bg-panel-2">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center border border-accent font-mono text-[11px] font-bold text-accent">CKR</span>
            <p className="font-semibold">Cakirov Yayın Paneli</p>
          </div>
          <div className="flex items-center gap-5 text-sm">
            <Link className="inline-flex items-center gap-1 text-text-secondary hover:text-accent" href="/" target="_blank" rel="noopener">Siteyi aç <ArrowUpRight size={15} aria-hidden /></Link>
            {authenticated && !localPublications && <form action={signOut}><button className="text-text-secondary hover:text-accent">Çıkış yap</button></form>}
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-[90rem] px-5 pb-12 pt-8 sm:px-8">
        {!authenticated && (
          <section className="mx-auto mt-8 max-w-sm rounded-lg border bg-bg-elevated/55 p-6">
            <h1 className="mb-4 font-display text-3xl font-bold">Yönetici girişi</h1>
            {adminConfigured ? (
              <form action={signIn} className="grid gap-4">
                {params.login === "failed" && <p role="alert" className="text-sm text-danger">Giriş yapılamadı. Bilgilerini kontrol et.</p>}
                <label className="grid gap-2 text-sm font-semibold">E-posta<input required className="rounded-md border border-border-strong bg-bg px-3 py-2.5" type="email" autoComplete="username" name="email" /></label>
                <label className="grid gap-2 text-sm font-semibold">Parola<input required className="rounded-md border border-border-strong bg-bg px-3 py-2.5" type="password" autoComplete="current-password" name="password" /></label>
                <button className="rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-text-inverse">Giriş yap</button>
              </form>
            ) : <p className="text-sm text-text-secondary">Yönetici bağlantısı henüz yapılandırılmadı.</p>}
          </section>
        )}
        {authenticated && !entries && <p role="alert" className="text-danger">İçerik listesi yüklenemedi. Sayfayı yeniden açmayı dene.</p>}
        {authenticated && entries && <>
          <nav aria-label="Yayın paneli" className="mb-7 flex flex-wrap items-center gap-4 border-b pb-4 text-sm">
            <Link href="/admin#icerikler" className="text-text-secondary hover:text-accent">İçerikler</Link>
            {entry && <Link href="/admin" className="inline-flex items-center gap-1 font-semibold text-accent"><Plus size={15} aria-hidden /> Yeni içerik</Link>}
            {localPublications && <span className="ml-auto font-mono text-xs text-accent">Yerel önizleme</span>}
          </nav>
          {params.saved && entry && <p role="status" className="mb-5 rounded-md border border-accent/50 bg-accent-soft px-4 py-3 text-sm">{entry.publishedAt ? "İçerik yayımlandı." : "Taslak kaydedildi."}</p>}
          <Editor key={entry ? `${entry.id}:${entry.updatedAt}` : "new"} entry={entry} />
          <section id="icerikler" className="mt-10" aria-labelledby="entries-title">
            <h2 id="entries-title" className="mb-4 text-xl font-bold">İçerikler</h2>
            {entries.length ? (
              <ul className="divide-y overflow-hidden rounded-lg border bg-bg-elevated/55">
                {entries.map((item) => (
                  <li key={item.id}>
                    <Link href={`/admin?edit=${item.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-accent-soft" aria-current={entry?.id === item.id ? "page" : undefined}>
                      <span className="min-w-0 flex-1 break-words font-semibold">{item.title || "Başlıksız taslak"}</span>
                      <span className="text-xs text-text-secondary">
                        {item.publishedAt ? ["Yayında", item.listed && "Yayınlar", item.featured && "Ana Sayfa"].filter(Boolean).join(" · ") : "Taslak"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-text-secondary">Kaydedilmiş içerik yok.</p>}
          </section>
        </>}
      </main>
    </div>
  );
}
