"use server";

import { redirect } from "next/navigation";
import { adminSignInPath, resetPublicationPassword } from "@/lib/publication-auth";

export async function setPassword(_previous: { error: string }, form: FormData) {
  const password = String(form.get("password") ?? "");
  const confirmation = String(form.get("confirmation") ?? "");
  const token = String(form.get("token") ?? "");
  if (password.length < 12 || password.length > 72 || Buffer.byteLength(password, "utf8") > 72) {
    return { error: "12–72 karakter arasında benzersiz bir parola gir." };
  }
  if (password !== confirmation) return { error: "Parolalar eşleşmiyor." };
  if (token.length > 8192 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    return { error: "E-postandaki parola belirleme bağlantısını kullan." };
  }
  let updated = false;
  try {
    updated = await resetPublicationPassword(token, password);
  } catch {}
  if (!updated) return { error: "Bağlantı kullanılamadı. Yeni bir parola kurtarma e-postası iste." };
  redirect(`${adminSignInPath}?status=password-set`);
}
