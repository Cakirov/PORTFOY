"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileText, LayoutGrid, Play } from "lucide-react";
import { PublicationArticle, PublicationCard } from "@/components/Publications";
import { emptyPublication, publicationPath, type Publication, type PublicationFields } from "@/lib/publications";
import { storeContent } from "./actions";

const fieldStyle = "mt-2 w-full min-w-0 rounded-md border border-border-strong bg-bg px-3 py-2.5 text-sm placeholder:text-text-secondary";
const panelStyle = "min-w-0 rounded-lg border bg-bg-elevated/55 p-5 sm:p-6";
const secondaryButton = "rounded-md border border-border-strong px-4 py-2.5 text-sm font-semibold hover:border-accent disabled:opacity-50";
const primaryButton = "rounded-md border border-accent bg-accent px-4 py-2.5 text-sm font-semibold text-text-inverse hover:bg-accent-strong disabled:opacity-50";
const optionButton = "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md border px-2 text-sm font-semibold aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent";
const locations = [
  { key: "listed", label: "Yayınlar", detail: "Tüm yayınların listesi" },
  { key: "featured", label: "Ana Sayfa", detail: "Öne Çıkan Yayınlar" },
] as const;

export function Editor({ entry }: { entry: Publication | null }) {
  const [content, setContent] = useState<PublicationFields>(entry ?? emptyPublication);
  const [topicText, setTopicText] = useState(entry?.topics.join(", ") ?? "");
  const [preview, setPreview] = useState<"card" | "page">("card");
  const [location, setLocation] = useState<(typeof locations)[number]["key"]>("featured");
  const [{ error }, formAction, pending] = useActionState(storeContent, { error: "" });
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const selected = locations.filter(({ key }) => content[key]);
  const currentLocation = selected.find(({ key }) => key === location) ?? selected[0];
  const publication = {
    ...content,
    topics: topicText.split(",").map((topic) => topic.trim()).filter(Boolean),
  };

  function change<K extends keyof PublicationFields>(key: K, value: PublicationFields[K]) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  return (
    <form action={formAction} noValidate>
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="version" value={entry?.updatedAt ?? ""} />
      <input type="hidden" name="kind" value={content.kind} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[.16em] text-accent">{entry?.publishedAt ? "Yayında" : "Taslak"}</p>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">{entry ? "İçeriği düzenle" : "Yeni içerik"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {entry?.publishedAt ? (
            <>
              <Link href={publicationPath(entry.id)} target="_blank" rel="noopener" className={secondaryButton}>Yayını aç</Link>
              <button className={secondaryButton} type="button" disabled={pending} onClick={() => setConfirmUnpublish(true)}>Yayından kaldır</button>
            </>
          ) : <button className={secondaryButton} name="intent" value="draft" type="submit" disabled={pending}>Taslağı kaydet</button>}
          <button className={primaryButton} name="intent" value="publish" type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : entry?.publishedAt ? "Değişiklikleri yayımla" : "Yayınla"}</button>
        </div>
      </div>
      {error && <p role="alert" className="mb-5 rounded-md border border-danger/50 bg-bg px-4 py-3 text-sm text-danger">{error}</p>}
      {confirmUnpublish && <div className="mb-5 flex flex-wrap items-center gap-3 rounded-md border border-accent/50 p-3">
        <p className="mr-auto text-sm">İçerik taslak olarak saklanacak ve ziyaretçiler artık göremeyecek.</p>
        <button className={secondaryButton} type="button" onClick={() => setConfirmUnpublish(false)}>Vazgeç</button>
        <button className={primaryButton} name="intent" value="draft" type="submit" disabled={pending}>Onayla</button>
      </div>}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_.72fr_1.18fr]">
        <section className={panelStyle} aria-labelledby="editor-title">
          <h2 id="editor-title" className="mb-4 text-lg font-bold">İçerik</h2>
          <div className="mb-5 flex gap-2" role="group" aria-label="İçerik türü">
            <button className={optionButton} type="button" aria-pressed={content.kind === "article"} onClick={() => change("kind", "article")}><FileText size={16} aria-hidden /> Yazı</button>
            <button className={optionButton} type="button" aria-pressed={content.kind === "video"} onClick={() => change("kind", "video")}><Play size={16} aria-hidden /> Video</button>
          </div>
          <div className="grid gap-4">
            <label className="text-sm font-semibold">Başlık
              <input className={fieldStyle} name="title" value={content.title} maxLength={150} placeholder="İçerik başlığı" onChange={(e) => change("title", e.target.value)} />
            </label>
            {content.kind === "video" && <label className="text-sm font-semibold">Video bağlantısı
              <input className={fieldStyle} name="videoUrl" type="url" value={content.videoUrl} maxLength={500} placeholder="YouTube veya Vimeo bağlantısı" onChange={(e) => change("videoUrl", e.target.value)} />
            </label>}
            <label className="text-sm font-semibold">{content.kind === "video" ? "Açıklama" : "Yazı metni"}
              <textarea className={`${fieldStyle} min-h-32 resize-y`} name="body" value={content.body} maxLength={30_000} placeholder="Buraya yaz…" onChange={(e) => change("body", e.target.value)} />
            </label>
            <label className="text-sm font-semibold">Konular
              <input className={fieldStyle} name="topics" value={topicText} placeholder="Ör. Oyun, Tasarım" maxLength={330} onChange={(e) => setTopicText(e.target.value)} />
              <span className="mt-1 block text-xs font-normal text-text-secondary">Konuları virgülle ayır.</span>
            </label>
            <label className="text-sm font-semibold">Kapak görseli <span className="font-normal text-text-secondary">· isteğe bağlı</span>
              <input className={fieldStyle} name="cover" type="url" value={content.cover} maxLength={1000} placeholder="https://…" onChange={(e) => change("cover", e.target.value)} />
            </label>
          </div>
        </section>

        <section className={panelStyle} aria-labelledby="placement-title">
          <h2 id="placement-title" className="mb-4 text-lg font-bold">Nerede görünsün?</h2>
          <div className="divide-y">
            {locations.map(({ key, label, detail }) => (
              <label key={key} className="flex cursor-pointer items-start gap-3 py-3">
                <input type="checkbox" name={key} checked={content[key]} className="mt-0.5 size-4 accent-accent" onChange={(e) => change(key, e.target.checked)} />
                <span className="min-w-0 text-sm font-semibold">{label}<span className="mt-1 block text-xs font-normal text-text-secondary">{detail}</span></span>
              </label>
            ))}
          </div>
        </section>

        <section className={panelStyle} aria-labelledby="preview-title">
          <h2 id="preview-title" className="mb-4 text-lg font-bold">Önizleme</h2>
          <div className="mb-4 flex gap-2" role="group" aria-label="Önizleme görünümü">
            <button className={optionButton} type="button" aria-pressed={preview === "card"} onClick={() => setPreview("card")}><LayoutGrid size={16} aria-hidden /> Sitedeki kart</button>
            <button className={optionButton} type="button" aria-pressed={preview === "page"} onClick={() => setPreview("page")}><FileText size={16} aria-hidden /> İçerik sayfası</button>
          </div>
          {preview === "card" && currentLocation && <>
            <label className="mb-4 block text-sm font-semibold">Görünüm yeri
              <select className={fieldStyle} value={currentLocation.key} onChange={(e) => setLocation(e.target.value as typeof location)}>
                {selected.map(({ key, label, detail }) => <option key={key} value={key}>{key === "featured" ? `${label} → ${detail}` : label}</option>)}
              </select>
            </label>
            <PublicationCard content={publication} />
          </>}
          {preview === "card" && !currentLocation && <p className="rounded-md border border-dashed p-5 text-sm text-text-secondary">Kartı görmek için bir görünüm yeri seç.</p>}
          {preview === "page" && <div className="rounded-md border bg-bg p-4 sm:p-5"><PublicationArticle content={publication} preview /></div>}
          <div className="mt-4 flex items-center gap-1.5 text-xs text-text-secondary"><ArrowUpRight size={14} aria-hidden /> {preview === "card" ? "Ziyaretçi bu karttan içeriği açar." : "Ziyaretçinin açacağı sayfa."}</div>
        </section>
      </div>
    </form>
  );
}
