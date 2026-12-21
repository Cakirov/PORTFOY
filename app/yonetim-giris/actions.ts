"use server";

import { redirect } from "next/navigation";
import { adminSignInPath, authenticatePublicationAdmin, enrollPublicationMfa, verifyPublicationMfa } from "@/lib/publication-auth";

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  let ok = false;
  if (email && email.length <= 254 && password && password.length <= 1024) {
    try {
      ok = await authenticatePublicationAdmin(email, password);
    } catch {}
  }
  redirect(ok ? adminSignInPath : `${adminSignInPath}?status=failed`);
}

type EnrollmentState = { qr?: string; error?: string };

export async function enroll(_state: EnrollmentState, form: FormData): Promise<EnrollmentState> {
  const code = String(form.get("setupCode") ?? "").trim();
  if (code.length >= 24 && code.length <= 256) {
    try {
      const qr = await enrollPublicationMfa(code);
      if (qr) return { qr };
    } catch {}
  }
  return { error: "Kurulum başlatılamadı. Kodu kontrol et veya oturumu yeniden başlat." };
}

export async function verify(form: FormData) {
  const code = String(form.get("code") ?? "").trim();
  let ok = false;
  if (/^\d{6}$/.test(code)) {
    try {
      ok = await verifyPublicationMfa(code);
    } catch {}
  }
  redirect(ok ? "/admin" : `${adminSignInPath}?status=code`);
}
