import "server-only";

import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "classroom_session";
// Safe token characters (prevents CRLF / cookie-attribute injection)
const SAFE_SESSION_VALUE_REGEX = /^[A-Za-z0-9._~+/=-]{8,512}$/;

export { SESSION_COOKIE_NAME };

/**
 * Validates that a cookie value is safe to forward in a `Cookie` HTTP header.
 */
export function sanitizeSessionToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!SAFE_SESSION_VALUE_REGEX.test(trimmed)) return null;
  return trimmed;
}

/**
 * Builds a single `Cookie` header containing only the validated classroom session.
 */
export function buildSessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE_NAME}=${token}`;
}

/**
 * Extracts and validates the `classroom_session` token from a backend `Set-Cookie` header.
 */
export function extractSessionTokenFromSetCookie(
  setCookieHeader: string | null
): string | null {
  if (!setCookieHeader) return null;
  const match = setCookieHeader.match(/(?:^|,\s*|\s*)classroom_session=([^;\s,]+)/);
  if (!match) return null;
  return sanitizeSessionToken(match[1]);
}

/**
 * Standard secure cookie options for `classroom_session`.
 */
export function getSessionCookieOptions(maxAge = 43200) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/**
 * Collects trusted origins for CSRF validation on state-changing requests.
 */
function getAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>();

  const addOrigin = (candidate: string | undefined | null) => {
    if (!candidate) return;
    const trimmed = candidate.trim();
    if (!trimmed) return;
    try {
      const normalized = trimmed.includes("://")
        ? new URL(trimmed).origin
        : new URL(`https://${trimmed}`).origin;
      allowed.add(normalized);
    } catch {
      // Ignore malformed env entries
    }
  };

  // Explicit comma-separated allowlist (recommended for custom production domains)
  const configured = process.env.CLASSROOM_ALLOWED_ORIGINS;
  if (configured) {
    for (const entry of configured.split(",")) {
      addOrigin(entry);
    }
  }

  // Vercel automatically sets these on preview & production deployments
  addOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  addOrigin(process.env.VERCEL_URL);

  // Match the current request's effective origin (works for localhost & reverse proxies)
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (host) {
    const isLocalHost =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("[::1]");
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : isLocalHost
          ? "http"
          : "https";
    addOrigin(`${proto}://${host}`);
  }

  return allowed;
}

/**
 * Validates that a state-changing request (POST/PUT/PATCH/DELETE) originates
 * from this application rather than a cross-site page (CSRF defense-in-depth).
 *
 * Returns a 403 NextResponse if rejected, or `null` if allowed.
 */
export function validateSameOrigin(request: Request): NextResponse | null {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite === "cross-site") {
    return NextResponse.json(
      { detail: "Cross-site requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const allowed = getAllowedOrigins(request);

  if (originHeader) {
    let requestOrigin: string;
    try {
      requestOrigin = new URL(originHeader).origin;
    } catch {
      return NextResponse.json(
        { detail: "Invalid request origin." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!allowed.has(requestOrigin)) {
      return NextResponse.json(
        { detail: "Cross-origin request blocked." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    return null;
  }

  if (refererHeader) {
    let refererOrigin: string;
    try {
      refererOrigin = new URL(refererHeader).origin;
    } catch {
      return NextResponse.json(
        { detail: "Invalid request referer." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!allowed.has(refererOrigin)) {
      return NextResponse.json(
        { detail: "Cross-origin request blocked." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    return null;
  }

  // In production, require Origin or Referer on browser state-changing requests
  // unless explicitly called with no browser context is needed.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { detail: "Missing request origin header." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  return null;
}

/**
 * Safely extracts a user-facing error message from a FastAPI error payload
 * for 4xx responses, without leaking stack traces, filesystem paths, or secrets.
 */
export function sanitizeBackendDetail(
  status: number,
  payload: unknown,
  fallback: string
): string {
  // Never reflect raw backend error text on 5xx server failures
  if (status >= 500) {
    return fallback;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "detail" in payload &&
    typeof (payload as { detail?: unknown }).detail === "string"
  ) {
    const detail = (payload as { detail: string }).detail.trim();
    const looksInternal =
      detail.includes("/srv/") ||
      detail.includes("/home/") ||
      detail.includes("/etc/") ||
      detail.includes("Traceback") ||
      detail.includes("postgresql://") ||
      detail.includes("postgres://") ||
      detail.length > 200;

    if (detail && !looksInternal) {
      return detail;
    }
  }

  return fallback;
}

/**
 * Safely parses JSON from a backend Response, returning `null` on invalid JSON.
 */
export async function safeJsonParse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Performs a fetch with a bounded timeout to avoid hanging serverless functions.
 */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}
