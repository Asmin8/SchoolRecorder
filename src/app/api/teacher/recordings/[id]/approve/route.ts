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
  validateSameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    const { id } = await context.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return NextResponse.json(
        { detail: "Invalid recording ID." },
        { status: 400, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const session = sanitizeSessionToken(
      (await cookies()).get(SESSION_COOKIE_NAME)?.value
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
      `${config.apiBaseUrl}/teacher/recordings/${id}/approve`,
      {
        method: "POST",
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
        "Approval failed."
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
