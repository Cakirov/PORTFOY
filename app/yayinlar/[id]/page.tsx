import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicationArticle } from "@/components/Publications";
import { getPublication } from "@/lib/publication-store";

export default async function PublicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = await getPublication(id);
  if (!content) notFound();
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-5 py-10 sm:px-10 sm:py-16">
      <Link href="/yayinlar" className="mb-8 inline-block text-sm font-semibold text-accent">← Yayınlar</Link>
      <PublicationArticle content={content} />
    </main>
  );
}
