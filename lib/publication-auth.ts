import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { databaseUrl, hasPublicationDatabase, localPublications, publicationPublicKey, publicationServiceKey } from "@/lib/publication-store";

export const adminSignInPath = "/yonetim-giris";
const secure = process.env.NODE_ENV === "production";
const prefix = secure ? "__Host-" : "";
const activeCookie = `${prefix}ckr-admin`;
const passwordCookie = `${prefix}ckr-admin-password`;
const setupCookie = `${prefix}ckr-admin-setup`;
const ownerId = process.env.CAKIROV_ADMIN_USER_ID;
const setupCode = process.env.CAKIROV_MFA_SETUP_CODE;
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
    .update("cakirov-admin/v2:").update(purpose).update(":").update(body).digest("base64url");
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
  return user?.id === ownerId ? user : null;
}

async function trustedFactor() {
  const query = new URLSearchParams({ select: "factor_id", owner_id: `eq.${ownerId}` });
  const response = await fetch(`${databaseUrl}/rest/v1/cakirov_admin_mfa?${query}`, {
    cache: "no-store", signal: AbortSignal.timeout(7000), headers: { apikey: publicationServiceKey! },
  });
  if (!response.ok) throw new Error("Administrator MFA is not configured");
  const [row] = await response.json();
  return uuid.safeParse(row?.factor_id).data ?? null;
}

async function pinFactor(factor: string) {
  const response = await fetch(`${databaseUrl}/rest/v1/cakirov_admin_mfa`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(7000),
    headers: { apikey: publicationServiceKey!, "Content-Type": "application/json" },
    body: JSON.stringify({ owner_id: ownerId, factor_id: factor }),
  });
  return response.ok || (response.status === 409 && await trustedFactor() === factor);
}

async function pendingFactor(token: string) {
  const value = await readCookie(setupCookie);
  const [id, binding] = value?.split(".") ?? [];
  return uuid.safeParse(id).success && binding && matches(binding, signature("factor", token)) ? id : null;
}

function isAal2(token: string) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).aal === "aal2";
  } catch {
    return false;
  }
}

export async function getPublicationAdminSession() {
  if (localPublications) return "local";
  const token = await readCookie(activeCookie);
  if (!token || !isAal2(token)) return null;
  try {
    const user = await owner(token);
    if (!user) return null;
    const factor = await trustedFactor();
    const trusted = factor !== null && Boolean(user.factors?.some(
      (item: { id: string; status: string; factor_type: string }) =>
        item.id === factor && item.status === "verified" && item.factor_type === "totp",
    ));
    return trusted ? token : null;
  } catch {
    return null;
  }
}

export async function authenticatePublicationAdmin(email: string, password: string) {
  if (!adminConfigured) return false;
  const session = await authRequest("token?grant_type=password", undefined, { email, password });
  if (session?.user?.id !== ownerId || typeof session.access_token !== "string") return false;
  await clearCookies(activeCookie, setupCookie);
  await writeCookie(passwordCookie, session.access_token, 300);
  return true;
}

export async function publicationMfaStep() {
  const token = await readCookie(passwordCookie);
  if (!token || !await owner(token)) return "password";
  if (await trustedFactor()) return "verify";
  if (await pendingFactor(token)) return "enrolling";
  return setupCode && setupCode.length >= 24 ? "setup" : "setup-unavailable";
}

export async function enrollPublicationMfa(code: string) {
  const token = await readCookie(passwordCookie);
  if (!token || !setupCode || setupCode.length < 24 || !matches(code, setupCode)
    || !await owner(token) || await trustedFactor() || await pendingFactor(token)) return null;
  const factor = await authRequest("factors", token, { factor_type: "totp", issuer: "Cakirov", friendly_name: "Cakirov Yayın Paneli" });
  if (!uuid.safeParse(factor?.id).success || typeof factor?.totp?.qr_code !== "string") return null;
  const svg = factor.totp.qr_code;
  if (!svg.trimStart().startsWith("<svg") || svg.length > 100_000) return null;
  await writeCookie(setupCookie, `${factor.id}.${signature("factor", token)}`, 300);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export async function verifyPublicationMfa(code: string) {
  const token = await readCookie(passwordCookie);
  if (!/^\d{6}$/.test(code) || !token || !await owner(token)) return false;
  const pinned = await trustedFactor();
  const factor = pinned ?? await pendingFactor(token);
  if (!factor) return false;
  const challenge = await authRequest(`factors/${factor}/challenge`, token, {});
  if (!uuid.safeParse(challenge?.id).success) return false;
  const session = await authRequest(`factors/${factor}/verify`, token, { challenge_id: challenge.id, code });
  const access = session?.access_token;
  if (typeof access !== "string" || !isAal2(access) || !await owner(access)) return false;
  if (!pinned && !await pinFactor(factor)) return false;
  await writeCookie(activeCookie, access, 1800);
  await clearCookies(passwordCookie, setupCookie);
  return true;
}

export async function clearPublicationSession() {
  await clearCookies(activeCookie, passwordCookie, setupCookie);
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
