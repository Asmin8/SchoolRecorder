import type { PlaybackStatus, Recording } from "@/types/recordings";

/**
 * Audio Playback Integration Layer
 * --------------------------------
 * The current Debian 13 FastAPI backend ONLY implements:
 *   - GET /health
 *   - GET /recordings
 *
 * It does NOT yet provide an audio streaming/playback endpoint.
 * This module cleanly separates the UI's audio player from the backend API
 * so future integration only requires updating this file and
 * `/api/recordings/stream/route.ts`.
 */

export interface PlaybackDescriptor {
  status: PlaybackStatus;
  streamUrl: string | null;
  statusLabel: string;
  description: string;
}

export function getPlaybackDescriptor(
  recording: Pick<Recording, "date" | "filename" | "playbackStatus" | "streamUrl">
): PlaybackDescriptor {
  if (recording.playbackStatus === "available" && recording.streamUrl) {
    return {
      status: "available",
      streamUrl: recording.streamUrl,
      statusLabel: "Ready to play",
      description: "Approved audio stream is available for classroom playback.",
    };
  }

  if (recording.playbackStatus === "backend_pending") {
    return {
      status: "backend_pending",
      streamUrl: null,
      statusLabel: "Audio pending backend",
      description:
        "Metadata is loaded, but the FastAPI backend does not yet provide an audio streaming endpoint.",
    };
  }

  return {
    status: "unavailable",
    streamUrl: null,
    statusLabel: "Unavailable",
    description: "This recording is currently unavailable for playback.",
  };
}

/**
 * Future server-side URL builder for the Next.js streaming proxy route.
 * Returns null while `CLASSROOM_AUDIO_PLAYBACK_ENABLED` is false.
 */
export function buildStreamProxyUrl(
  date: string,
  filename: string,
  playbackEnabled: boolean
): string | null {
  if (!playbackEnabled) return null;
  const params = new URLSearchParams({ date, filename });
  return `/api/recordings/stream?${params.toString()}`;
}
