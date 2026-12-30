import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServerConfig } from "@/lib/config";
import { isSafeFilename, isValidDateString } from "@/lib/format";
import {
  buildSessionCookieHeader,
  fetchWithTimeout,
  sanitizeSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const session = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  if (!session) {
    return NextResponse.json(
      { error: "Login required" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { searchParams } = request.nextUrl;
  const date = searchParams.get("date") ?? "";
  const filename = searchParams.get("filename") ?? "";

  if (!isValidDateString(date) || !isSafeFilename(filename)) {
    return NextResponse.json(
      { error: "Invalid recording" },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  let config;
  try {
    config = getServerConfig();
  } catch {
    return NextResponse.json(
      { error: "Audio backend is not configured" },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  if (!config.audioPlaybackEnabled) {
    return NextResponse.json(
      { error: "Audio playback is disabled" },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const cookieHeader = buildSessionCookieHeader(session);
  const authHeaders: Record<string, string> = {
    Cookie: cookieHeader,
    Accept: "application/json",
  };
  if (config.apiKey) {
    authHeaders.Authorization = `Bearer ${config.apiKey}`;
  }

  try {
    const listResponse = await fetchWithTimeout(
      `${config.apiBaseUrl}/recordings`,
      {
        headers: authHeaders,
        cache: "no-store",
      },
      config.requestTimeoutMs
    );

    if (!listResponse.ok) {
      return NextResponse.json(
        { error: "Unable to verify recording access" },
        {
          status:
            listResponse.status === 401 || listResponse.status === 403
              ? listResponse.status
              : 502,
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }

    const data = (await listResponse.json()) as {
      recordings?: Array<{ id?: number; date?: string; filename?: string }>;
    };
    const recording = data.recordings?.find(
      (item) => item.date === date && item.filename === filename
    );

    if (
      !recording ||
      typeof recording.id !== "number" ||
      !Number.isInteger(recording.id) ||
      recording.id <= 0
    ) {
      return NextResponse.json(
        { error: "Recording not found" },
        { status: 404, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const headers = new Headers({ Cookie: cookieHeader });
    if (config.apiKey) {
      headers.set("Authorization", `Bearer ${config.apiKey}`);
    }
    const range = request.headers.get("range");
    const ifRange = request.headers.get("if-range");

    if (range) headers.set("Range", range);
    if (ifRange) headers.set("If-Range", ifRange);

    const audioResponse = await fetch(
      `${config.apiBaseUrl}/recordings/${recording.id}/audio`,
      { headers, cache: "no-store" }
    );

    // Do not reflect raw backend error bodies for unauthorized/forbidden/server errors.
    if (audioResponse.status === 401 || audioResponse.status === 403) {
      return NextResponse.json(
        { error: "Access denied" },
        {
          status: audioResponse.status,
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }

    if (audioResponse.status === 404) {
      return NextResponse.json(
        { error: "Recording not found" },
        { status: 404, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    if (audioResponse.status >= 500) {
      return NextResponse.json(
        { error: "Audio backend is unavailable" },
        { status: 502, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
    ]) {
      const value = audioResponse.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    responseHeaders.set("Cache-Control", "private, no-store");
    responseHeaders.set("X-Content-Type-Options", "nosniff");
    responseHeaders.set("Vary", "Range, Cookie");

    return new Response(audioResponse.body, {
      status: audioResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { error: "Audio backend is unavailable" },
      { status: 502, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
