"use server";

import { redirect } from "next/navigation";
import { adminSignInPath, authenticatePublicationAdmin } from "@/lib/publication-auth";

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  let ok = false;
  if (email && email.length <= 254 && password && password.length <= 1024) {
    try {
      ok = await authenticatePublicationAdmin(email, password);
    } catch {}
  }
  redirect(ok ? "/admin" : `${adminSignInPath}?status=failed`);
}
