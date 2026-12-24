import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { PenLine } from "lucide-react";
import { adminConfigured, getPublicationAdminSession } from "@/lib/publication-auth";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Giriş", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await connection();
  if (await getPublicationAdminSession()) redirect("/admin");
  if (!adminConfigured) notFound();
  const { status } = await searchParams;
  const input = "h-12 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-base transition-colors focus:border-accent focus:outline-none";

  return (
    <main id="main-content" className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-[27rem]">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-accent/35 bg-accent-soft text-accent"><PenLine size={23} aria-hidden /></span>
          <p className="text-base font-semibold">Cakirov Yayın Paneli</p>
        </div>
        <section aria-labelledby="sign-in-heading" className="rounded-2xl border bg-panel-2 p-6 shadow-xl shadow-black/15 sm:p-8">
          <h1 id="sign-in-heading" className="mb-6 font-display text-3xl font-bold">Yönetici girişi</h1>
          {status === "failed" && <p role="alert" className="mb-5 rounded-lg border border-danger/40 px-3 py-2.5 text-sm text-danger">Giriş yapılamadı. E-posta adresini ve parolanı kontrol et.</p>}
          {status === "password-set" && <p role="status" className="mb-5 text-sm text-secondary">Parolan kaydedildi. Yeni parolanla giriş yap.</p>}
          <form action={signIn} className="grid gap-5">
            <label className="grid gap-2 text-sm font-semibold">E-posta<input required className={input} type="email" autoComplete="username" name="email" /></label>
            <label className="grid gap-2 text-sm font-semibold">Parola<input required className={input} type="password" autoComplete="current-password" name="password" /></label>
            <button className="mt-1 min-h-12 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-text-inverse transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">Giriş yap</button>
          </form>
        </section>
      </div>
    </main>
  );
}
