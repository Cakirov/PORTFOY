import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { adminConfigured, getPublicationAdminSession } from "@/lib/publication-auth";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Giriş", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await connection();
  if (await getPublicationAdminSession()) redirect("/admin");
  if (!adminConfigured) notFound();
  const { status } = await searchParams;
  const input = "rounded-md border border-border-strong bg-bg px-3 py-2.5";

  return (
    <main id="main-content" className="mx-auto max-w-sm px-5 py-16">
      <section className="rounded-lg border bg-bg-elevated/55 p-6">
        <h1 className="mb-5 font-display text-3xl font-bold">Yönetici girişi</h1>
        {status === "failed" && <p role="alert" className="mb-4 text-sm text-danger">Giriş yapılamadı. Bilgilerini kontrol et.</p>}
        {status === "password-set" && <p role="status" className="mb-4 text-sm">Parolan kaydedildi. Yeni parolanla giriş yap.</p>}
        <form action={signIn} className="grid gap-4">
          <label className="grid gap-2 text-sm font-semibold">E-posta<input required className={input} type="email" autoComplete="username" name="email" /></label>
          <label className="grid gap-2 text-sm font-semibold">Parola<input required className={input} type="password" autoComplete="current-password" name="password" /></label>
          <button className="rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-text-inverse">Giriş yap</button>
        </form>
      </section>
    </main>
  );
}
