import { z } from "zod";

export type Video = { provider: "YouTube" | "Vimeo"; embed: string };

export function videoFromUrl(value: string): Video | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const [, first, second] = url.pathname.split("/");
    const host = url.hostname.replace(/^www\./, "");
    const youtubeId = host === "youtu.be" ? first
      : ["youtube.com", "m.youtube.com"].includes(host)
        ? first === "watch" ? url.searchParams.get("v")
          : ["shorts", "embed", "live"].includes(first) ? second : null
        : null;
    if (youtubeId && /^[\w-]{11}$/.test(youtubeId)) {
      return { provider: "YouTube", embed: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
    }
    const vimeoId = host === "vimeo.com" ? first
      : host === "player.vimeo.com" && first === "video" ? second : null;
    if (vimeoId && /^\d{1,15}$/.test(vimeoId)) {
      const hash = host === "vimeo.com" ? second : url.searchParams.get("h");
      const query = hash && /^[a-z0-9]{6,20}$/i.test(hash) ? `?h=${hash}` : "";
      return { provider: "Vimeo", embed: `https://player.vimeo.com/video/${vimeoId}${query}` };
    }
  } catch {}
  return null;
}

export const publicationFields = z.object({
  kind: z.enum(["article", "video"]),
  title: z.string().trim().max(150),
  body: z.string().trim().max(30_000),
  videoUrl: z.string().trim().max(500),
  cover: z.string().trim().max(1000),
  topics: z.array(z.string().trim().min(1).max(40)).max(8),
  listed: z.boolean(),
  featured: z.boolean(),
  listedOrder: z.number().int().min(1).max(999).optional(),
  featuredOrder: z.number().int().min(1).max(999).optional(),
});

export const publicationRecord = publicationFields.extend({
  id: z.uuid(),
  publishedAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
});

export type PublicationFields = z.infer<typeof publicationFields>;
export type Publication = z.infer<typeof publicationRecord>;

export const emptyPublication: PublicationFields = {
  kind: "article", title: "", body: "", videoUrl: "", cover: "",
  topics: [], listed: true, featured: false,
};

export const featuredPublicationLimit = 3;
export const publicationOrderKeys = { listed: "listedOrder", featured: "featuredOrder" } as const;
export type PublicationLocation = keyof typeof publicationOrderKeys;
export type PlacementEntry = Pick<Publication, "id" | "title" | "kind" | "listed" | "featured" | "listedOrder" | "featuredOrder" | "publishedAt">;

export function comparePublicationPlacement(a: PlacementEntry, b: PlacementEntry, location: PublicationLocation) {
  const key = publicationOrderKeys[location];
  return (a[key] ?? 1000) - (b[key] ?? 1000)
    || Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!)
    || b.id.localeCompare(a.id);
}

export function coverUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port) return url.href;
  } catch {}
  return null;
}

export function publicationPath(id: string) {
  return `/yayinlar/${id}`;
}
