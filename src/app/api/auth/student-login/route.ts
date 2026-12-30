import { NextResponse } from "next/server";
import { getServerConfig } from "@/lib/config";
import {
  extractSessionTokenFromSetCookie,
  fetchWithTimeout,
  getSessionCookieOptions,
  safeJsonParse,
  sanitizeBackendDetail,
  SESSION_COOKIE_NAME,
  validateSameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    const body = (await safeJsonParse(request as unknown as Response)) as {
      access_code?: unknown;
    } | null;

    if (typeof body?.access_code !== "string" || !body.access_code.trim()) {
      return NextResponse.json(
        { detail: "Enter your classroom code." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const config = getServerConfig();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const response = await fetchWithTimeout(
      `${config.apiBaseUrl}/auth/student-login`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ access_code: body.access_code }),
        cache: "no-store",
      },
      config.requestTimeoutMs
    );

    const data = await safeJsonParse(response);
    if (!response.ok) {
      const detail = sanitizeBackendDetail(
        response.status,
        data,
        "Invalid classroom access code."
      );
      return NextResponse.json(
        { detail },
        {
          status: response.status >= 500 ? 502 : response.status,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const token = extractSessionTokenFromSetCookie(
      response.headers.get("set-cookie")
    );
    if (!token) {
      return NextResponse.json(
        { detail: "Backend did not issue a valid session." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
    result.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return result;
  } catch {
    return NextResponse.json(
      { detail: "Cannot connect to classroom server." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
