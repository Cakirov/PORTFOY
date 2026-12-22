"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminSignInPath, clearPublicationSession, getPublicationAdminSession } from "@/lib/publication-auth";
import { getPublication, savePublication } from "@/lib/publication-store";
import { coverUrl, publicationFields, publicationPath, videoFromUrl } from "@/lib/publications";

function optionalOrder(value: FormDataEntryValue | null) {
  if (value === null || value === "") return undefined;
  return typeof value === "string" && /^\d{1,3}$/.test(value) ? Number(value) : NaN;
}

export async function signOut() {
  await clearPublicationSession();
  redirect(adminSignInPath);
}

export async function storeContent(_previous: { error: string }, form: FormData) {
  const token = await getPublicationAdminSession();
  if (!token) return { error: "Oturumun sona erdi. Giriş yaptıktan sonra tekrar dene." };
  const id = String(form.get("id") ?? "") || null;
  const version = String(form.get("version") ?? "") || null;
  const intent = form.get("intent");
  if (intent !== "draft" && intent !== "publish") return { error: "Geçersiz işlem." };
  const result = publicationFields.safeParse({
    kind: form.get("kind"),
    title: form.get("title"),
    body: form.get("body"),
    videoUrl: form.get("videoUrl") ?? "",
    cover: form.get("cover"),
    topics: String(form.get("topics") ?? "").split(",").map((topic) => topic.trim()).filter(Boolean),
    listed: form.has("listed"),
    featured: form.has("featured"),
    listedOrder: form.has("listed") ? optionalOrder(form.get("listedOrder")) : undefined,
    featuredOrder: form.has("featured") ? optionalOrder(form.get("featuredOrder")) : undefined,
  });
  if (!result.success) return { error: "Alan uzunluklarını, konu etiketlerini ve 1–999 arasındaki sıra değerlerini kontrol et." };
  const fields = result.data;
  if (fields.cover && !coverUrl(fields.cover)) return { error: "Kapak için HTTPS görsel bağlantısı gir." };
  if (fields.kind === "article") fields.videoUrl = "";
  if (fields.kind === "video" && fields.videoUrl && !videoFromUrl(fields.videoUrl)) {
    return { error: "Geçerli bir YouTube veya Vimeo bağlantısı gir." };
  }
  if (intent === "publish") {
    if (!fields.title) return { error: "Yayımlamak için başlık ekle." };
    if (fields.kind === "article" && !fields.body) return { error: "Yayımlamak için yazının metnini ekle." };
    if (fields.kind === "video" && !fields.videoUrl) return { error: "Yayımlamak için video bağlantısı ekle." };
    if (!fields.listed && !fields.featured) return { error: "Yayımlamak için en az bir yer seç." };
  }
  const uniqueTopics = new Map(fields.topics.map((topic) => [topic.toLocaleLowerCase("tr"), topic]));
  const updatedAt = new Date().toISOString();
  const recordId = id ?? randomUUID();
  try {
    const previous = id ? await getPublication(id, token) : null;
    if (id && (!previous || previous.updatedAt !== version)) {
      return { error: "İçerik başka bir sekmede değişmiş. Sayfayı yenileyip tekrar dene." };
    }
    const publishedAt = intent === "publish" ? previous?.publishedAt ?? updatedAt : null;
    const saved = await savePublication({
      ...fields, id: recordId, publishedAt, updatedAt, topics: [...uniqueTopics.values()],
    }, version, token);
    if (!saved) return { error: "İçerik değişmiş. Sayfayı yenileyip tekrar dene." };
  } catch {
    return { error: "İçerik kaydedilemedi. Biraz sonra tekrar dene." };
  }
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/yayinlar");
  revalidatePath(publicationPath(recordId));
  redirect(`/admin?edit=${recordId}&saved=${intent}`);
}
