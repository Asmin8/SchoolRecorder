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
import type {
  GroupedRecordings,
  HealthApiResponse,
  HealthCheckResult,
  RawRecording,
  Recording,
  RecordingsApiResponse,
  RecordingsResult,
} from "@/types/recordings";

function buildHeaders(apiKey: string | null): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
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
 * or returns mock data when `CLASSROOM_USE_MOCK_DATA=true`.
 */
export async function fetchRecordings(): Promise<RecordingsResult> {
  const config = getServerConfig();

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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs);

  try {
    const response = await fetch(`${config.apiBaseUrl}/recordings`, {
      method: "GET",
      headers: buildHeaders(config.apiKey),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Backend responded with HTTP ${response.status} ${response.statusText}`
      );
    }

    const data = (await response.json()) as RecordingsApiResponse;
    if (!data || !Array.isArray(data.recordings)) {
      throw new Error("Unexpected response format from /recordings endpoint.");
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
    const message =
      err instanceof Error && err.name === "AbortError"
        ? `Timed out waiting for backend after ${config.requestTimeoutMs}ms.`
        : err instanceof Error
          ? err.message
          : "Unable to reach the classroom backend API.";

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
        notice: `Backend unreachable (${message}). Showing fallback sample data.`,
        error: null,
      };
    }

    return {
      source: "backend",
      count: 0,
      recordings: [],
      playbackEnabled: config.audioPlaybackEnabled,
      notice: null,
      error: message,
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
  filename: string
): Promise<{
  recording: Recording | null;
  source: RecordingsResult["source"];
  error: string | null;
  invalidParams: boolean;
}> {
  if (!isValidDateString(date) || !isSafeFilename(filename)) {
    return {
      recording: null,
      source: "backend",
      error: "Invalid recording date or filename.",
      invalidParams: true,
    };
  }

  const result = await fetchRecordings();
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
  const config = getServerConfig();
  const checkedAt = new Date().toISOString();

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
        backendStatus: `http_${response.status}`,
        playbackEnabled: config.audioPlaybackEnabled,
        checkedAt,
        message: `Backend /health returned HTTP ${response.status}.`,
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
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Backend health check timed out."
        : err instanceof Error
          ? err.message
          : "Backend is unreachable.";

    return {
      ok: false,
      source: "unreachable",
      backendStatus: "unreachable",
      playbackEnabled: config.audioPlaybackEnabled,
      checkedAt,
      message,
    };
  } finally {
    clearTimeout(timeout);
  }
}
