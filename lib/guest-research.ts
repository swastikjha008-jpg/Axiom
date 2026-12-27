import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const researchId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const guestResearchLimit = 24;
const cookiePrefix = "axiom_run_";
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/api/axiom/research",
  maxAge: 60 * 60 * 24 * 90,
} as const;

function signature(id: string, expires: string, key: string) {
  return createHmac("sha256", key).update(`axiom:guest-research:v1:${id}:${expires}`).digest("base64url");
}

export function guestResearchIds(request: NextRequest, key: string) {
  const ids = new Set<string>();
  const now = Math.floor(Date.now() / 1000);
  for (const { name, value } of request.cookies.getAll()) {
    if (!name.startsWith(cookiePrefix)) continue;
    const id = name.slice(cookiePrefix.length);
    const match = /^(\d{10})\.([\w-]{43})$/.exec(value);
    if (!researchId.test(id) || !match || Number(match[1]) <= now) continue;
    if (timingSafeEqual(Buffer.from(match[2]), Buffer.from(signature(id, match[1], key)))) ids.add(id);
  }
  return ids;
}

export function grantResearch(response: NextResponse, id: string, key: string) {
  const expires = String(Math.floor(Date.now() / 1000) + cookieOptions.maxAge);
  response.cookies.set(cookiePrefix + id, `${expires}.${signature(id, expires, key)}`, cookieOptions);
}

export function forgetResearch(response: NextResponse, id: string) {
  response.cookies.set(cookiePrefix + id, "", { ...cookieOptions, maxAge: 0 });
}
