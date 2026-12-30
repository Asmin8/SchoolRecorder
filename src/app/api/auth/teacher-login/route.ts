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
      display_name?: unknown;
      password?: unknown;
    } | null;

    if (
      typeof body?.display_name !== "string" ||
      !body.display_name.trim() ||
      typeof body?.password !== "string" ||
      !body.password
    ) {
      return NextResponse.json(
        { detail: "Enter your teacher username and password." },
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
      `${config.apiBaseUrl}/auth/teacher-login`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          display_name: body.display_name,
          password: body.password,
        }),
        cache: "no-store",
      },
      config.requestTimeoutMs
    );

    const data = await safeJsonParse(response);

    if (!response.ok) {
      const detail = sanitizeBackendDetail(
        response.status,
        data,
        "Invalid teacher credentials."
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
