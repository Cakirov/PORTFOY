"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie, authenticatePublicationAdmin, isPublicationAdmin } from "@/lib/publication-auth";
import { getPublication, savePublication } from "@/lib/publication-store";
import { coverUrl, publicationFields, publicationPath, videoFromUrl } from "@/lib/publications";

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  let authenticated = false;
  if (email && email.length <= 254 && password && password.length <= 1024) {
    try {
      authenticated = await authenticatePublicationAdmin(email, password);
    } catch {}
  }
  redirect(authenticated ? "/admin" : "/admin?login=failed");
}

export async function signOut() {
  (await cookies()).set(adminCookie, "", { path: "/admin", maxAge: 0 });
  redirect("/admin");
}

export async function storeContent(_previous: { error: string }, form: FormData) {
  if (!await isPublicationAdmin()) return { error: "Oturumun sona erdi. Giriş yaptıktan sonra tekrar dene." };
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
  });
  if (!result.success) return { error: "Alan uzunluklarını ve konu etiketlerini kontrol et." };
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
    const previous = id ? await getPublication(id, false) : null;
    if (id && (!previous || previous.updatedAt !== version)) {
      return { error: "İçerik başka bir sekmede değişmiş. Sayfayı yenileyip tekrar dene." };
    }
    const publishedAt = intent === "publish" ? previous?.publishedAt ?? updatedAt : null;
    const saved = await savePublication({
      ...fields, id: recordId, publishedAt, updatedAt, topics: [...uniqueTopics.values()],
    }, version);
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
