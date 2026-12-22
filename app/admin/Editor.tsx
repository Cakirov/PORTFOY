"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Eye, FileText, House, LayoutGrid, List, Play } from "lucide-react";
import { PublicationArticle, PublicationCard } from "@/components/Publications";
import {
  comparePublicationPlacement, emptyPublication, featuredPublicationLimit, publicationOrderKeys, publicationPath,
  type PlacementEntry, type Publication, type PublicationFields, type PublicationLocation,
} from "@/lib/publications";
import { storeContent } from "./actions";

const field = "mt-2 block w-full min-w-0 rounded-lg border border-border-strong/70 bg-bg/80 px-3 py-2.5 text-sm placeholder:text-text-secondary focus:border-accent focus:outline-none";
const panel = "min-w-0 rounded-2xl border bg-panel-2/65 p-4 sm:p-6";
const secondaryButton = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border-strong px-3.5 py-2 text-sm font-semibold transition hover:border-accent disabled:opacity-50";
const primaryButton = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-accent bg-accent px-4 py-2 text-sm font-bold text-text-inverse transition hover:bg-accent-strong disabled:opacity-50";
const tabButton = "inline-flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-text-secondary transition hover:text-text-primary aria-pressed:bg-bg-elevated aria-pressed:text-text-primary";

const destinations = [
  { key: "listed", label: "Yayınlar", description: "Tüm yazı ve videoların listelendiği sayfa.", path: "/yayinlar", icon: List },
  { key: "featured", label: "Ana Sayfa", description: "Giriş bölümünün altındaki Öne Çıkan Yayınlar.", path: "/#yayinlar", icon: House },
] as const;

export function Editor({ entry, placements }: { entry: Publication | null; placements: PlacementEntry[] }) {
  const [content, setContent] = useState<PublicationFields>(entry ?? emptyPublication);
  const [topicText, setTopicText] = useState(entry?.topics.join(", ") ?? "");
  const [preview, setPreview] = useState<"card" | "page">("card");
  const [location, setLocation] = useState<PublicationLocation>(entry?.featured && !entry.listed ? "featured" : "listed");
  const [previewDate] = useState(() => new Date().toISOString());
  const [{ error }, formAction, pending] = useActionState(storeContent, { error: "" });
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const draftId = entry?.id ?? "~new";
  const publication = {
    ...content,
    topics: topicText.split(",").map((topic) => topic.trim()).filter(Boolean),
    publishedAt: entry?.publishedAt ?? previewDate,
  };
  const placement: PlacementEntry = { ...publication, id: draftId };
  const ordered = [...placements.filter((item) => item.id !== draftId), placement]
    .filter((item) => item[location])
    .sort((a, b) => comparePublicationPlacement(a, b, location));
  const position = ordered.findIndex((item) => item.id === draftId);
  const start = location === "featured" ? 0 : Math.max(0, Math.min(position - 1, ordered.length - 3));
  const neighbors = ordered.slice(start, start + featuredPublicationLimit);
  const outsideFeatured = location === "featured" && position >= featuredPublicationLimit;
  const activeDestination = destinations.find(({ key }) => key === location)!;

  function change<K extends keyof PublicationFields>(key: K, value: PublicationFields[K]) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  return (
    <form action={formAction} noValidate className="min-w-0">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="version" value={entry?.updatedAt ?? ""} />
      <input type="hidden" name="kind" value={content.kind} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${entry?.publishedAt ? "border-secondary/35 bg-secondary-soft text-secondary" : "bg-bg-elevated text-text-secondary"}`}>
              <span className="size-1.5 rounded-full bg-current" />{entry?.publishedAt ? "Yayında" : entry ? "Taslak" : "Yeni taslak"}
            </span>
            <Link href="#icerikler" className="text-xs text-text-secondary underline lg:hidden">İçerik arşivi</Link>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{entry ? "İçeriği düzenle" : "Yeni içerik"}</h1>
          {entry?.title && <p className="mt-1 break-words text-sm text-text-secondary">{entry.title}</p>}
          <nav aria-label="Düzenleyici bölümleri" className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            <a href="#yayin-konumu" className="text-accent hover:underline">Yayın konumu</a>
            <a href="#yayin-onizleme" className="text-text-secondary hover:text-text-primary hover:underline">Önizleme</a>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {entry?.publishedAt ? (
            <>
              <Link href={publicationPath(entry.id)} target="_blank" rel="noopener" className={secondaryButton}>Yayını aç <ArrowUpRight size={15} aria-hidden /></Link>
              <button className={secondaryButton} type="button" disabled={pending} onClick={() => setConfirmUnpublish(true)}>Yayından kaldır</button>
            </>
          ) : <button className={secondaryButton} name="intent" value="draft" type="submit" disabled={pending}>Taslağı kaydet</button>}
          <button className={primaryButton} name="intent" value="publish" type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : entry?.publishedAt ? "Değişiklikleri yayımla" : "Yayımla"}</button>
        </div>
      </div>
      {error && <p role="alert" className="mb-5 rounded-xl border border-danger/45 bg-bg px-4 py-3 text-sm text-danger">{error}</p>}
      {confirmUnpublish && <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-accent/50 bg-accent-soft p-4">
        <p className="mr-auto text-sm">İçerik siteden kaldırılıp taslak olarak saklanacak.</p>
        <button className={secondaryButton} type="button" onClick={() => setConfirmUnpublish(false)}>Vazgeç</button>
        <button className={primaryButton} name="intent" value="draft" type="submit" disabled={pending}>Yayından kaldır</button>
      </div>}

      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.24fr)_minmax(18rem,1fr)]">
        <div className="grid min-w-0 gap-5">
          <section className={panel} aria-labelledby="editor-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="editor-title" className="font-display text-2xl font-bold">İçerik</h2>
              <div className="flex min-w-36 gap-1 rounded-lg border bg-bg/80 p-1" role="group" aria-label="İçerik türü">
                <button className={tabButton} type="button" aria-pressed={content.kind === "article"} onClick={() => change("kind", "article")}><FileText size={14} aria-hidden /> Yazı</button>
                <button className={tabButton} type="button" aria-pressed={content.kind === "video"} onClick={() => change("kind", "video")}><Play size={14} aria-hidden /> Video</button>
              </div>
            </div>
            <div className="grid gap-4">
              <label className="text-sm font-semibold">Başlık
                <input className={field} name="title" value={content.title} maxLength={150} placeholder="İçerik başlığı" onChange={(event) => change("title", event.target.value)} />
              </label>
              {content.kind === "video" && <label className="text-sm font-semibold">Video bağlantısı
                <input className={field} name="videoUrl" type="url" value={content.videoUrl} maxLength={500} placeholder="YouTube veya Vimeo bağlantısı" onChange={(event) => change("videoUrl", event.target.value)} />
              </label>}
              <label className="text-sm font-semibold">{content.kind === "video" ? "Video açıklaması" : "Yazı metni"}
                <textarea className={`${field} min-h-44 resize-y leading-relaxed`} name="body" value={content.body} maxLength={30_000} placeholder="Buraya yaz…" onChange={(event) => change("body", event.target.value)} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 min-[1450px]:grid-cols-2">
                <label className="text-sm font-semibold">Konular
                  <input className={field} name="topics" value={topicText} placeholder="Tasarım, Yazılım" maxLength={330} onChange={(event) => setTopicText(event.target.value)} />
                  <span className="mt-1.5 block text-xs font-normal text-text-secondary">Virgülle ayır. En fazla 8 konu.</span>
                </label>
                <label className="text-sm font-semibold">Kapak görseli <span className="font-normal text-text-secondary">· isteğe bağlı</span>
                  <input className={field} name="cover" type="url" value={content.cover} maxLength={1000} placeholder="https://…" onChange={(event) => change("cover", event.target.value)} />
                </label>
              </div>
            </div>
          </section>

          <section id="yayin-konumu" className={`${panel} scroll-mt-5`} aria-labelledby="placement-title">
            <h2 id="placement-title" className="font-display text-2xl font-bold">Yayın konumu</h2>
            <p id="placement-help" className="mb-4 mt-1 text-sm leading-relaxed text-text-secondary">Numaralı içerikler küçükten büyüğe önce gösterilir. Aynı numaradaki ve numarasız içerikler kendi içinde yeniden eskiye sıralanır.</p>
            <div className="grid gap-3">
              {destinations.map(({ key, label, description, icon: Icon }) => {
                const orderKey = publicationOrderKeys[key];
                const checked = content[key];
                return (
                  <div key={key} className={`rounded-xl border p-3.5 transition ${checked ? "border-accent/40 bg-accent-soft/50" : "bg-bg/55"}`}>
                    <label className="flex cursor-pointer items-center gap-3">
                      <Icon size={19} className={`shrink-0 ${checked ? "text-accent" : "text-text-secondary"}`} aria-hidden />
                      <span className="min-w-0 flex-1 text-sm font-bold">{label}<span className="mt-0.5 block text-xs font-normal leading-relaxed text-text-secondary">{description}</span></span>
                      <input type="checkbox" name={key} checked={checked} className="size-5 shrink-0 accent-accent" onChange={(event) => {
                        change(key, event.target.checked);
                        setLocation(key);
                        setPreview("card");
                      }} />
                    </label>
                    {checked && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <label className="flex items-center gap-2 text-xs font-semibold">Sıra
                        <input name={orderKey} aria-label={`${label} sırası`} aria-describedby="placement-help" type="number" min={1} max={999} step={1} inputMode="numeric" placeholder="Otomatik" value={content[orderKey] ?? ""} className="w-24 rounded-md border border-border-strong bg-bg px-2 py-1.5 text-xs focus:border-accent focus:outline-none" onChange={(event) => change(orderKey, event.target.value === "" ? undefined : Number(event.target.value))} />
                      </label>
                      <a href="#yayin-onizleme" className="text-xs font-semibold text-accent hover:underline" onClick={() => { setLocation(key); setPreview("card"); }}>Yerleşimi gör</a>
                    </div>}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <section id="yayin-onizleme" className={`${panel} scroll-mt-5 md:sticky md:top-5`} aria-labelledby="preview-title">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 id="preview-title" className="flex items-center gap-2 font-display text-2xl font-bold"><Eye size={20} className="text-accent" aria-hidden /> Önizleme</h2>
          </div>
          <div className="mb-4 flex gap-1 rounded-lg border bg-bg/80 p-1" role="group" aria-label="Önizleme görünümü">
            <button className={tabButton} type="button" aria-pressed={preview === "card"} onClick={() => setPreview("card")}><LayoutGrid size={14} aria-hidden /> Yerleşim</button>
            <button className={tabButton} type="button" aria-pressed={preview === "page"} onClick={() => setPreview("page")}><FileText size={14} aria-hidden /> İçerik sayfası</button>
          </div>
          {preview === "card" ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Önizleme konumu">
                {destinations.map(({ key, label }) => <button key={key} type="button" aria-pressed={location === key} onClick={() => setLocation(key)} className="rounded-full border px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary aria-pressed:border-accent/45 aria-pressed:bg-accent-soft aria-pressed:font-semibold aria-pressed:text-accent">{label}</button>)}
              </div>
              <div className="overflow-hidden rounded-xl border bg-bg/80">
                <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5 text-xs font-semibold text-text-secondary">
                  <span>{location === "featured" ? "Öne Çıkan Yayınlar" : "Tüm yayınlar"}</span>
                  <Link href={activeDestination.path} target="_blank" rel="noopener" aria-label={`${activeDestination.label} sayfasını aç`} className="rounded p-1 hover:text-accent"><ArrowUpRight size={14} aria-hidden /></Link>
                </div>
                {position < 0 ? <p className="p-4 text-sm text-text-secondary">Bu konum seçili değil.</p> : (
                  <>
                    <ol className="space-y-1 p-2.5" start={start + 1}>
                      {neighbors.map((item, index) => <li key={item.id} className={`flex items-center gap-2 rounded-md px-2 py-2 text-xs ${item.id === draftId ? "bg-accent-soft font-semibold text-accent" : "text-text-secondary"}`}>
                        <span className="w-6 shrink-0 text-center font-mono tabular-nums">{start + index + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{item.title || "Başlıksız içerik"}</span>
                        {item.id === draftId && <Check size={13} className="shrink-0" aria-label="Bu içerik" />}
                      </li>)}
                    </ol>
                    {outsideFeatured && <p role="status" className="border-t px-3 py-3 text-xs leading-relaxed text-accent">Bu içerik {position + 1}. sırada. Ana sayfada ilk {featuredPublicationLimit} kart görünür.</p>}
                  </>
                )}
              </div>
              <div className="mx-auto mt-4 max-w-sm overflow-hidden rounded-xl"><PublicationCard content={publication} /></div>
            </>
          ) : <div className="max-h-[36rem] overflow-auto rounded-xl border bg-bg/80 p-4 sm:p-5"><PublicationArticle content={publication} preview /></div>}
        </section>
      </div>
    </form>
  );
}
