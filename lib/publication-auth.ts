import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { databaseUrl, hasPublicationDatabase, localPublications, publicationPublicKey, publicationServiceKey } from "@/lib/publication-store";

export const adminSignInPath = "/yonetim-giris";
const secure = process.env.NODE_ENV === "production";
const prefix = secure ? "__Host-" : "";
const activeCookie = `${prefix}ckr-admin-session`;
const legacyCookie = `${prefix}ckr-admin`;
const passwordCookie = `${prefix}ckr-admin-password`;
const setupCookie = `${prefix}ckr-admin-setup`;
const ownerId = process.env.CAKIROV_ADMIN_USER_ID;
const uuid = z.uuid();
export const adminConfigured = Boolean(hasPublicationDatabase && publicationServiceKey && uuid.safeParse(ownerId).success);

const cookieOptions = { httpOnly: true, secure, sameSite: "strict", path: "/" } as const;

function matches(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function signature(purpose: string, body: string) {
  return createHmac("sha256", publicationServiceKey!)
    .update("cakirov-admin/v3:").update(purpose).update(":").update(body).digest("base64url");
}

async function writeCookie(name: string, value: string, seconds: number) {
  const body = `${value}~${Math.floor(Date.now() / 1000) + seconds}`;
  (await cookies()).set(name, `${body}~${signature(name, body)}`, { ...cookieOptions, maxAge: seconds });
}

async function readCookie(name: string) {
  if (!adminConfigured) return null;
  const raw = (await cookies()).get(name)?.value;
  const [value, expires, mac, extra] = raw?.split("~") ?? [];
  if (!value || !expires || !mac || extra !== undefined || !/^\d{10}$/.test(expires)) return null;
  if (Number(expires) <= Date.now() / 1000 || !matches(mac, signature(name, `${value}~${expires}`))) return null;
  return value;
}

async function clearCookies(...names: string[]) {
  const jar = await cookies();
  for (const name of names) jar.set(name, "", { ...cookieOptions, maxAge: 0 });
}

async function authRequest(path: string, token?: string, body?: object, method = body ? "POST" : "GET") {
  const response = await fetch(`${databaseUrl}/auth/v1/${path}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(7000),
    headers: {
      apikey: publicationPublicKey!,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok || response.status === 204) return null;
  return response.json();
}

async function owner(token: string) {
  const user = await authRequest("user", token);
  return user?.id === ownerId && user.email_confirmed_at ? user : null;
}

export async function getPublicationAdminSession() {
  if (localPublications) return "local";
  const token = await readCookie(activeCookie);
  if (!token) return null;
  try {
    return await owner(token) ? token : null;
  } catch {
    return null;
  }
}

export async function authenticatePublicationAdmin(email: string, password: string) {
  if (!adminConfigured) return false;
  const session = await authRequest("token?grant_type=password", undefined, { email, password });
  if (session?.user?.id !== ownerId || !session.user.email_confirmed_at
    || typeof session.access_token !== "string") return false;
  await clearCookies(legacyCookie, passwordCookie, setupCookie);
  await writeCookie(activeCookie, session.access_token, 1800);
  return true;
}

export async function clearPublicationSession() {
  await clearCookies(activeCookie, legacyCookie, passwordCookie, setupCookie);
}

export async function resetPublicationPassword(accessToken: string, password: string) {
  if (!adminConfigured) return false;
  if (!await owner(accessToken)) return false;
  const claims = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8"));
  const now = Math.floor(Date.now() / 1000);
  if (!Array.isArray(claims.amr) || !claims.amr.some((entry: { method: string; timestamp: number }) =>
    entry?.method === "otp" && Number.isInteger(entry.timestamp) && entry.timestamp >= now - 900 && entry.timestamp <= now + 60,
  )) return false;
  const updated = await authRequest("user", accessToken, { password }, "PUT");
  if (updated?.id !== ownerId) return false;
  await clearPublicationSession();
  return true;
}
