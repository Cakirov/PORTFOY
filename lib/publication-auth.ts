import "server-only";
import { cookies } from "next/headers";
import { databaseUrl, hasPublicationDatabase, localPublications } from "@/lib/publication-store";

export const adminCookie = "cakirov_admin";
const publicKey = process.env.CAKIROV_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;
const ownerId = process.env.CAKIROV_ADMIN_USER_ID;
export const adminConfigured = Boolean(hasPublicationDatabase && publicKey && ownerId);

export async function isPublicationAdmin() {
  if (localPublications) return true;
  if (!adminConfigured) return false;
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) return false;
  try {
    const response = await fetch(`${databaseUrl}/auth/v1/user`, {
      cache: "no-store", signal: AbortSignal.timeout(7000),
      headers: { apikey: publicKey!, Authorization: `Bearer ${token}` },
    });
    return response.ok && (await response.json()).id === ownerId;
  } catch {
    return false;
  }
}

export async function authenticatePublicationAdmin(email: string, password: string) {
  if (!adminConfigured) return false;
  const response = await fetch(`${databaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(7000),
    headers: { apikey: publicKey!, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) return false;
  const session = await response.json();
  if (session.user?.id !== ownerId || typeof session.access_token !== "string") return false;
  (await cookies()).set(adminCookie, session.access_token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/admin", maxAge: session.expires_in,
  });
  return true;
}
