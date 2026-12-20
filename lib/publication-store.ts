import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { publicationRecord, type Publication } from "@/lib/publications";

const directory = join(process.cwd(), ".cakirov-content");
export const localPublications = process.env.NODE_ENV === "development"
  && process.env.CAKIROV_LOCAL_ADMIN === "1";

export const databaseUrl = (process.env.CAKIROV_SUPABASE_URL ?? process.env.SUPABASE_URL)?.replace(/\/$/, "");
const secret = process.env.CAKIROV_SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SECRET_KEY;
export const hasPublicationDatabase = Boolean(databaseUrl && secret);

async function database(query: Record<string, string>, init: RequestInit = {}) {
  const url = `${databaseUrl}/rest/v1/cakirov_publications?${new URLSearchParams(query)}`;
  const response = await fetch(url, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(7000),
    headers: { apikey: secret!, "Content-Type": "application/json", ...init.headers },
  });
  if (!response.ok) throw new Error(`Publication storage returned ${response.status}`);
  const rows: { content: unknown }[] = await response.json();
  return rows.map((row) => publicationRecord.parse(row.content));
}

async function readLocal(id: string): Promise<Publication | null> {
  try {
    return publicationRecord.parse(JSON.parse(await readFile(join(directory, `${id}.json`), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function getPublications(view: "admin" | "listed" | "featured") {
  if (localPublications) {
    await mkdir(directory, { recursive: true });
    const files = (await readdir(directory)).filter((name) => name.endsWith(".json"));
    const rows = (await Promise.all(files.map((name) => readLocal(name.slice(0, -5)))))
      .filter((row): row is Publication => row !== null);
    if (view === "admin") return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const published = rows.filter((row) => row.publishedAt && row[view])
      .sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));
    return view === "featured" ? published.slice(0, 3) : published;
  }
  if (!hasPublicationDatabase) return [];
  if (view === "admin") return database({ select: "content", order: "updated_at.desc" });
  return database({
    select: "content",
    published_at: "not.is.null",
    [view]: "eq.true",
    order: "published_at.desc,id.desc",
    ...(view === "featured" ? { limit: "3" } : {}),
  });
}

export async function getPublication(id: string, publishedOnly = true) {
  if (!publicationRecord.shape.id.safeParse(id).success) return null;
  if (localPublications) {
    const row = await readLocal(id);
    return publishedOnly && !row?.publishedAt ? null : row;
  }
  if (!hasPublicationDatabase) return null;
  const [row] = await database({
    select: "content", id: `eq.${id}`, ...(publishedOnly ? { published_at: "not.is.null" } : {}),
  });
  return row ?? null;
}

let localWrite = Promise.resolve(false);

export async function savePublication(row: Publication, previousVersion: string | null) {
  if (localPublications) {
    const write = localWrite.catch(() => false).then(async () => {
      const previous = await readLocal(row.id);
      if ((previous?.updatedAt ?? null) !== previousVersion) return false;
      await mkdir(directory, { recursive: true });
      const temporary = join(directory, `${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, JSON.stringify(row), { flag: "wx" });
        await rename(temporary, join(directory, `${row.id}.json`));
      } finally {
        await rm(temporary, { force: true });
      }
      return true;
    });
    localWrite = write;
    return write;
  }
  if (!hasPublicationDatabase) throw new Error("Publication storage is not configured");
  const body = JSON.stringify({
    id: row.id, content: row, listed: row.listed, featured: row.featured,
    published_at: row.publishedAt, updated_at: row.updatedAt,
  });
  const query: Record<string, string> = previousVersion
    ? { id: `eq.${row.id}`, updated_at: `eq.${previousVersion}`, select: "content" }
    : { select: "content" };
  const saved = await database(query, {
    method: previousVersion ? "PATCH" : "POST",
    headers: { Prefer: "return=representation" }, body,
  });
  return saved.length === 1;
}
