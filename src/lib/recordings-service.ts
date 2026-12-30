import "server-only";

import { buildStreamProxyUrl } from "@/lib/audio-playback";
import { getServerConfig } from "@/lib/config";
import {
  extractAudioFormat,
  extractTimeFromFilename,
  isSafeFilename,
  isValidDateString,
} from "@/lib/format";
import { MOCK_RECORDINGS_RESPONSE } from "@/lib/mock-data";
import {
  buildSessionCookieHeader,
  sanitizeSessionToken,
} from "@/lib/security";
import type {
  GroupedRecordings,
  HealthApiResponse,
  HealthCheckResult,
  RawRecording,
  Recording,
  RecordingsApiResponse,
  RecordingsResult,
} from "@/types/recordings";

function buildHeaders(
  apiKey: string | null,
  sessionCookie?: string
): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const safeToken = sanitizeSessionToken(sessionCookie);
  if (safeToken) {
    headers.Cookie = buildSessionCookieHeader(safeToken);
  }
  return headers;
}

/**
 * Normalizes raw FastAPI records, discarding empty (`size_bytes <= 0`) or invalid entries
 * so unavailable recordings are never displayed to students.
 */
export function normalizeRecordings(
  rawList: RawRecording[],
  playbackEnabled: boolean
): Recording[] {
  const normalized: Recording[] = [];

  for (const item of rawList) {
    if (
      !item ||
      typeof item.date !== "string" ||
      typeof item.filename !== "string" ||
      typeof item.size_bytes !== "number"
    ) {
      continue;
    }

    if (!Number.isFinite(item.size_bytes) || item.size_bytes <= 0) {
      continue;
    }

    if (!isValidDateString(item.date) || !isSafeFilename(item.filename)) {
      continue;
    }

    const streamUrl = buildStreamProxyUrl(
      item.date,
      item.filename,
      playbackEnabled
    );

    normalized.push({
      id: `${item.date}/${item.filename}`,
      date: item.date,
      filename: item.filename,
      sizeBytes: item.size_bytes,
      format: extractAudioFormat(item.filename),
      recordedTime: extractTimeFromFilename(item.filename),
      playbackStatus: streamUrl ? "available" : "backend_pending",
      detailsHref: `/recordings/${encodeURIComponent(item.date)}/${encodeURIComponent(item.filename)}`,
      streamUrl,
    });
  }

  // Sort newest first (date descending, then filename descending)
  return normalized.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.filename.localeCompare(a.filename);
  });
}

/**
 * Groups an already-sorted list of recordings by date, preserving date order.
 */
export function groupRecordingsByDate(
  recordings: Recording[],
  sortOrder: "newest" | "oldest" = "newest"
): GroupedRecordings[] {
  const groups = new Map<string, Recording[]>();

  for (const recording of recordings) {
    const existing = groups.get(recording.date);
    if (existing) {
      existing.push(recording);
    } else {
      groups.set(recording.date, [recording]);
    }
  }

  const dates = Array.from(groups.keys()).sort((a, b) =>
    sortOrder === "newest" ? b.localeCompare(a) : a.localeCompare(b)
  );

  return dates.map((date) => {
    const items = [...(groups.get(date) ?? [])].sort((a, b) =>
      sortOrder === "newest"
        ? b.filename.localeCompare(a.filename)
        : a.filename.localeCompare(b.filename)
    );
    const totalSizeBytes = items.reduce((sum, item) => sum + item.sizeBytes, 0);
    return { date, recordings: items, totalSizeBytes };
  });
}

/**
 * Fetches recordings server-side from the FastAPI backend (`GET /recordings`),
 * or returns mock data only when explicitly enabled outside production.
 */
export async function fetchRecordings(
  sessionCookie?: string
): Promise<RecordingsResult> {
  let config;
  try {
    config = getServerConfig();
  } catch {
    return {
      source: "backend",
      count: 0,
      recordings: [],
      playbackEnabled: false,
      notice: null,
      error: "Classroom server configuration is incomplete.",
    };
  }

  if (config.useMockData) {
    const recordings = normalizeRecordings(
      MOCK_RECORDINGS_RESPONSE.recordings,
      config.audioPlaybackEnabled
    );
    return {
      source: "mock",
      count: recordings.length,
      recordings,
      playbackEnabled: config.audioPlaybackEnabled,
      notice:
        "Previewing sample data (CLASSROOM_USE_MOCK_DATA=true). Connect your Debian 13 FastAPI backend when ready.",
      error: null,
    };
  }

  const safeToken = sanitizeSessionToken(sessionCookie);
  if (!safeToken) {
    return {
      source: "backend",
      count: 0,
      recordings: [],
      playbackEnabled: config.audioPlaybackEnabled,
      notice: null,
      error: "Login required.",
      unauthorized: true,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs);

  try {
    const response = await fetch(`${config.apiBaseUrl}/recordings`, {
      method: "GET",
      headers: buildHeaders(config.apiKey, safeToken),
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return {
        source: "backend",
        count: 0,
        recordings: [],
        playbackEnabled: config.audioPlaybackEnabled,
        notice: null,
        error: "Your session has expired. Please sign in again.",
        unauthorized: true,
      };
    }

    if (!response.ok) {
      return {
        source: "backend",
        count: 0,
        recordings: [],
        playbackEnabled: config.audioPlaybackEnabled,
        notice: null,
        error: "Unable to load recordings from the classroom server.",
      };
    }

    const data = (await response.json()) as RecordingsApiResponse;
    if (!data || !Array.isArray(data.recordings)) {
      return {
        source: "backend",
        count: 0,
        recordings: [],
        playbackEnabled: config.audioPlaybackEnabled,
        notice: null,
        error: "Received an invalid response from the classroom server.",
      };
    }

    const recordings = normalizeRecordings(
      data.recordings,
      config.audioPlaybackEnabled
    );

    return {
      source: "backend",
      count: recordings.length,
      recordings,
      playbackEnabled: config.audioPlaybackEnabled,
      notice: null,
      error: null,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const safeError = isTimeout
      ? "The classroom server took too long to respond."
      : "Unable to reach the classroom server.";

    if (config.allowMockFallback) {
      const recordings = normalizeRecordings(
        MOCK_RECORDINGS_RESPONSE.recordings,
        config.audioPlaybackEnabled
      );
      return {
        source: "mock_fallback",
        count: recordings.length,
        recordings,
        playbackEnabled: config.audioPlaybackEnabled,
        notice: "Backend unreachable. Showing fallback sample data.",
        error: null,
      };
    }

    return {
      source: "backend",
      count: 0,
      recordings: [],
      playbackEnabled: config.audioPlaybackEnabled,
      notice: null,
      error: safeError,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Finds a single validated recording by date and filename.
 */
export async function fetchRecordingByKey(
  date: string,
  filename: string,
  sessionCookie?: string
): Promise<{
  recording: Recording | null;
  source: RecordingsResult["source"];
  error: string | null;
  invalidParams: boolean;
  unauthorized?: boolean;
}> {
  if (!isValidDateString(date) || !isSafeFilename(filename)) {
    return {
      recording: null,
      source: "backend",
      error: "Invalid recording date or filename.",
      invalidParams: true,
    };
  }

  const result = await fetchRecordings(sessionCookie);
  if (result.unauthorized) {
    return {
      recording: null,
      source: result.source,
      error: result.error,
      invalidParams: false,
      unauthorized: true,
    };
  }

  if (result.error) {
    return {
      recording: null,
      source: result.source,
      error: result.error,
      invalidParams: false,
    };
  }

  const match =
    result.recordings.find(
      (item) => item.date === date && item.filename === filename
    ) ?? null;

  return {
    recording: match,
    source: result.source,
    error: null,
    invalidParams: false,
  };
}

/**
 * Checks the FastAPI backend health endpoint (`GET /health`).
 */
export async function checkBackendHealth(): Promise<HealthCheckResult> {
  const checkedAt = new Date().toISOString();

  let config;
  try {
    config = getServerConfig();
  } catch {
    return {
      ok: false,
      source: "unreachable",
      backendStatus: "misconfigured",
      playbackEnabled: false,
      checkedAt,
      message: "Classroom server configuration is incomplete.",
    };
  }

  if (config.useMockData) {
    return {
      ok: true,
      source: "mock",
      backendStatus: "mock_mode",
      playbackEnabled: config.audioPlaybackEnabled,
      checkedAt,
      message: "Mock data mode is enabled. Backend connectivity check skipped.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs);

  try {
    const response = await fetch(`${config.apiBaseUrl}/health`, {
      method: "GET",
      headers: buildHeaders(config.apiKey),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        source: "unreachable",
        backendStatus: "error",
        playbackEnabled: config.audioPlaybackEnabled,
        checkedAt,
        message: "Classroom backend health check failed.",
      };
    }

    const payload = (await response.json()) as HealthApiResponse;
    return {
      ok: true,
      source: "backend",
      backendStatus:
        typeof payload.status === "string" ? payload.status : "healthy",
      playbackEnabled: config.audioPlaybackEnabled,
      checkedAt,
      message: "Connected to classroom FastAPI backend.",
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";

    return {
      ok: false,
      source: "unreachable",
      backendStatus: "unreachable",
      playbackEnabled: config.audioPlaybackEnabled,
      checkedAt,
      message: isTimeout
        ? "Backend health check timed out."
        : "Backend is unreachable.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
