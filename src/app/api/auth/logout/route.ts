import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServerConfig } from "@/lib/config";
import {
  buildSessionCookieHeader,
  fetchWithTimeout,
  getSessionCookieOptions,
  sanitizeSessionToken,
  SESSION_COOKIE_NAME,
  validateSameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const token = sanitizeSessionToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value
  );

  if (token) {
    try {
      const config = getServerConfig();
      const headers: Record<string, string> = {
        Cookie: buildSessionCookieHeader(token),
      };
      if (config.apiKey) {
        headers.Authorization = `Bearer ${config.apiKey}`;
      }
      await fetchWithTimeout(
        `${config.apiBaseUrl}/auth/logout`,
        {
          method: "POST",
          headers,
          cache: "no-store",
        },
        config.requestTimeoutMs
      );
    } catch {
      // Still clear local session cookie even if backend logout fails
    }
  }

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
  return response;
}
