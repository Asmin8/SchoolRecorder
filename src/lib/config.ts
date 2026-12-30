import "server-only";

export interface ServerConfig {
  apiBaseUrl: string;
  apiKey: string | null;
  useMockData: boolean;
  allowMockFallback: boolean;
  audioPlaybackEnabled: boolean;
  requestTimeoutMs: number;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return value.trim().toLowerCase() === "true";
}

function resolveApiBaseUrl(): string {
  const rawBaseUrl = process.env.CLASSROOM_API_BASE_URL?.trim();
  const isProduction = process.env.NODE_ENV === "production";
  const isVercel = process.env.VERCEL === "1";

  if (!rawBaseUrl) {
    if (isProduction || isVercel) {
      throw new Error("Missing CLASSROOM_API_BASE_URL configuration.");
    }
    return "http://127.0.0.1:8000";
  }

  let parsed: URL;
  try {
    parsed = new URL(rawBaseUrl);
  } catch {
    throw new Error("Invalid CLASSROOM_API_BASE_URL configuration.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Invalid CLASSROOM_API_BASE_URL protocol.");
  }

  // On Vercel deployments, require HTTPS to protect credentials, cookies, and audio in transit.
  if (isVercel && parsed.protocol !== "https:") {
    throw new Error("CLASSROOM_API_BASE_URL must use HTTPS on Vercel.");
  }

  // Strip trailing slashes and preserve origin + optional base path prefix.
  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
}

/**
 * Reads server-only environment variables.
 * Never import this module from a Client Component.
 */
export function getServerConfig(): ServerConfig {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    apiBaseUrl: resolveApiBaseUrl(),
    apiKey: process.env.CLASSROOM_API_KEY?.trim() || null,
    // Mock data and mock fallback are always disabled in production.
    useMockData: isProduction
      ? false
      : parseBoolean(process.env.CLASSROOM_USE_MOCK_DATA, false),
    allowMockFallback: isProduction
      ? false
      : parseBoolean(process.env.CLASSROOM_ALLOW_MOCK_FALLBACK, false),
    audioPlaybackEnabled: parseBoolean(
      process.env.CLASSROOM_AUDIO_PLAYBACK_ENABLED,
      false
    ),
    requestTimeoutMs: 5000,
  };
}
