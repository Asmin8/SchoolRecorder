/**
 * Exact shape of a single recording returned by the Debian 13 FastAPI backend
 * (`GET /recordings`).
 */
export interface RawRecording {
  date: string;
  filename: string;
  size_bytes: number;
}

/**
 * Exact shape returned by the FastAPI backend `GET /recordings` endpoint.
 */
export interface RecordingsApiResponse {
  count: number;
  recordings: RawRecording[];
}

/**
 * Playback readiness status for a recording.
 *
 * The current FastAPI backend does NOT yet expose an audio streaming endpoint,
 * so live recordings default to `"backend_pending"`.
 */
export type PlaybackStatus = "available" | "backend_pending" | "unavailable";

/**
 * Enriched recording model used throughout the Next.js UI.
 * Never includes raw server filesystem paths.
 */
export interface Recording {
  /** Stable URL-safe identifier derived from date and filename. */
  id: string;
  date: string;
  filename: string;
  sizeBytes: number;
  /** Audio container extension without leading dot, e.g. "AAC". */
  format: string;
  /** Optional time extracted from filenames formatted like "13-22-56.aac". */
  recordedTime: string | null;
  playbackStatus: PlaybackStatus;
  /** Relative href for the Recording Details page. */
  detailsHref: string;
  /**
   * Future-ready server-side stream URL.
   * Remains `null` until the backend audio playback endpoint is implemented.
   */
  streamUrl: string | null;
}

export type DataSource = "backend" | "mock" | "mock_fallback";

export interface RecordingsResult {
  source: DataSource;
  count: number;
  recordings: Recording[];
  playbackEnabled: boolean;
  /** Non-fatal notice when running in mock or fallback mode. */
  notice: string | null;
  /** Populated only when the backend failed and fallback is disabled. */
  error: string | null;
  /** True when the backend rejected the session with HTTP 401. */
  unauthorized?: boolean;
}

export interface HealthApiResponse {
  status: string;
  [key: string]: unknown;
}

export interface HealthCheckResult {
  ok: boolean;
  source: DataSource | "unreachable";
  backendStatus: string;
  playbackEnabled: boolean;
  checkedAt: string;
  message: string;
}

export interface GroupedRecordings {
  date: string;
  recordings: Recording[];
  totalSizeBytes: number;
}
