import Link from "next/link";
import { ArrowUpRight, FileText, Play } from "lucide-react";
import { coverUrl, publicationPath, videoFromUrl, type Publication, type PublicationFields } from "@/lib/publications";

function Cover({ content }: { content: PublicationFields }) {
  const cover = coverUrl(content.cover);
  const Icon = content.kind === "video" ? Play : FileText;
  return (
    <div className="relative grid aspect-[16/8] place-items-center overflow-hidden border-b bg-panel-2 bg-[linear-gradient(var(--grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--grid-line)_1px,transparent_1px)] bg-[size:24px_24px]">
      {/* The remote image is rendered by the browser, without forwarding it through the site. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cover && <img src={cover} loading="lazy" referrerPolicy="no-referrer" alt="" className="absolute inset-0 size-full object-cover" />}
      {(!cover || content.kind === "video") && <span className="relative grid size-13 place-items-center border border-accent/55 bg-bg text-accent"><Icon size={22} aria-hidden="true" /></span>}
    </div>
  );
}

export function PublicationCard({ content, href }: { content: PublicationFields; href?: string }) {
  const title = content.title || "İçerik başlığı";
  const text = content.body.trim().replace(/\s+/g, " ");
  const summary = text.length > 150 ? `${text.slice(0, 147)}…` : text;
  const card = (
    <>
      <Cover content={content} />
      <div className="p-5">
        <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-accent">
          {content.kind === "video" ? "Video" : "Yazı"}{content.topics[0] ? ` · ${content.topics[0]}` : ""}
        </p>
        <h3 className="break-words text-xl font-bold leading-snug">{title}</h3>
        {summary && <p className="mt-2 break-words text-sm leading-relaxed text-text-secondary">{summary}</p>}
      </div>
    </>
  );
  const classes = "block h-full overflow-hidden border bg-bg-elevated";
  return href ? <Link href={href} className={`${classes} transition-colors hover:border-accent focus-visible:border-accent`}>{card}</Link>
    : <div className={classes}>{card}</div>;
}

export function PublicationArticle({ content, preview = false }: { content: PublicationFields & { publishedAt?: string | null }; preview?: boolean }) {
  const video = content.kind === "video" ? videoFromUrl(content.videoUrl) : null;
  const date = content.publishedAt ? new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" }).format(new Date(content.publishedAt)) : null;
  return (
    <article className="min-w-0">
      <p className="mb-3 break-words font-mono text-xs font-semibold uppercase tracking-wider text-accent">
        {[content.kind === "video" ? "Video" : "Yazı", date, ...content.topics].filter(Boolean).join(" · ")}
      </p>
      <h1 className={`break-words font-display font-bold leading-tight ${preview ? "text-2xl" : "text-4xl sm:text-5xl"}`}>{content.title || "İçerik başlığı"}</h1>
      {(video || coverUrl(content.cover)) && (
        <div className="mt-6 overflow-hidden border">
          {video && !preview ? <iframe className="aspect-video w-full" src={video.embed} title={content.title}
            allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
            : <Cover content={content} />}
        </div>
      )}
      {content.body && <div className={`mt-6 whitespace-pre-wrap break-words leading-relaxed ${preview ? "text-sm" : "text-lg"}`}>{content.body}</div>}
    </article>
  );
}

export function PublicationsGrid({ entries }: { entries: Publication[] }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {entries.map((entry) => <PublicationCard key={entry.id} content={entry} href={publicationPath(entry.id)} />)}
  </div>;
}

export function FeaturedPublications({ entries }: { entries: Publication[] }) {
  if (!entries.length) return null;
  return (
    <section id="yayinlar" className="container-max px-(--section-px) py-(--section-py)">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">Öne Çıkan Yayınlar</h2>
        <Link href="/yayinlar" className="inline-flex items-center gap-1 text-sm font-semibold text-accent">Tüm yayınlar <ArrowUpRight size={16} aria-hidden /></Link>
      </div>
      <PublicationsGrid entries={entries} />
    </section>
  );
}
