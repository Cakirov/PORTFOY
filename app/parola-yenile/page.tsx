import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { adminConfigured } from "@/lib/publication-auth";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "Parola belirle", robots: { index: false, follow: false } };

export default async function PasswordPage() {
  await connection();
  if (!adminConfigured) notFound();
  return (
    <main id="main-content" className="mx-auto max-w-sm px-5 py-16">
      <section className="rounded-lg border bg-bg-elevated/55 p-6">
        <h1 className="mb-5 font-display text-3xl font-bold">Parolanı belirle</h1>
        <PasswordForm />
      </section>
    </main>
  );
}
