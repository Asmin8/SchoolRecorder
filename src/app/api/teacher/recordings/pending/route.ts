import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServerConfig } from "@/lib/config";
import {
  buildSessionCookieHeader,
  fetchWithTimeout,
  safeJsonParse,
  sanitizeBackendDetail,
  sanitizeSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = sanitizeSessionToken(
      cookieStore.get(SESSION_COOKIE_NAME)?.value
    );

    if (!session) {
      return NextResponse.json(
        { detail: "Please sign in." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const config = getServerConfig();
    const headers: Record<string, string> = {
      Cookie: buildSessionCookieHeader(session),
      Accept: "application/json",
    };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const response = await fetchWithTimeout(
      `${config.apiBaseUrl}/teacher/recordings/pending`,
      {
        headers,
        cache: "no-store",
      },
      config.requestTimeoutMs
    );

    const data = await safeJsonParse(response);

    if (!response.ok) {
      const detail = sanitizeBackendDetail(
        response.status,
        data,
        "Unable to load pending recordings."
      );
      return NextResponse.json(
        { detail },
        {
          status: response.status >= 500 ? 502 : response.status,
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }

    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json(
      { detail: "Cannot connect to classroom server." },
      { status: 502, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
