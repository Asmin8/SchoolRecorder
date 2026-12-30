"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Clock, Loader2, Pause, Play, Volume2 } from "lucide-react";
import { getPlaybackDescriptor } from "@/lib/audio-playback";
import { formatDuration } from "@/lib/format";
import type { Recording } from "@/types/recordings";

interface AudioPlayerProps {
  recording: Recording;
  compact?: boolean;
}

/**
 * Reusable Audio Player component.
 *
 * When `recording.streamUrl` is present (future backend streaming endpoint),
 * it drives a real HTML5 `<audio>` element with play/pause, progress scrubbing,
 * elapsed/total duration, and loading/error handling.
 *
 * While the FastAPI backend does not yet expose an audio playback endpoint,
 * it renders the full player layout in a clearly labeled disabled state rather
 * than faking playback.
 */
export function AudioPlayer({ recording, compact = false }: AudioPlayerProps) {
  const descriptor = getPlaybackDescriptor(recording);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const canPlay = descriptor.status === "available" && Boolean(descriptor.streamUrl);

  useEffect(() => {
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  }, [recording.id, descriptor.streamUrl]);

  const handleTogglePlay = async () => {
    if (!canPlay || !audioRef.current) return;
    setAudioError(null);

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    try {
      setIsLoading(true);
      await audioRef.current.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError("Could not start audio playback. The stream may be unavailable.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!canPlay || !audioRef.current || duration <= 0) return;
    const nextTime = Number(event.target.value);
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-slate-50/70 ${
        compact ? "p-3.5" : "p-5"
      }`}
    >
      {canPlay && descriptor.streamUrl && (
        <audio
          ref={audioRef}
          src={descriptor.streamUrl}
          preload="metadata"
          onLoadStart={() => setIsLoading(true)}
          onCanPlay={() => setIsLoading(false)}
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration || 0);
            setIsLoading(false);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onError={() => {
            setIsLoading(false);
            setIsPlaying(false);
            setAudioError(
              "Audio stream failed to load. Check backend availability and permissions."
            );
          }}
        />
      )}

      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={handleTogglePlay}
          disabled={!canPlay}
          aria-label={
            canPlay
              ? isPlaying
                ? `Pause ${recording.filename}`
                : `Play ${recording.filename}`
              : "Playback unavailable until backend streaming endpoint is added"
          }
          className={`flex shrink-0 items-center justify-center rounded-full transition-all ${
            compact ? "h-10 w-10" : "h-12 w-12"
          } ${
            canPlay
              ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 active:scale-95"
              : "cursor-not-allowed bg-slate-200 text-slate-400"
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className={compact ? "h-4 w-4" : "h-5 w-5"} />
          ) : (
            <Play className={`${compact ? "h-4 w-4" : "h-5 w-5"} translate-x-0.5`} />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span className="truncate text-slate-700">
              {canPlay ? recording.filename : descriptor.statusLabel}
            </span>
            <span className="shrink-0 tabular-nums">
              {formatDuration(currentTime)} / {duration > 0 ? formatDuration(duration) : "--:--"}
            </span>
          </div>

          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.1}
              value={duration > 0 ? currentTime : 0}
              onChange={handleSeek}
              disabled={!canPlay || duration <= 0}
              aria-label="Audio playback progress"
              className={`h-1.5 w-full appearance-none rounded-full bg-slate-200 accent-indigo-600 ${
                canPlay && duration > 0 ? "cursor-pointer" : "cursor-not-allowed opacity-70"
              }`}
              style={{
                background: canPlay
                  ? `linear-gradient(to right, #4f46e5 ${progressPercent}%, #e2e8f0 ${progressPercent}%)`
                  : "#e2e8f0",
              }}
            />
          </div>
        </div>

        {!compact && (
          <Volume2
            className={`hidden h-4 w-4 shrink-0 sm:block ${
              canPlay ? "text-slate-500" : "text-slate-300"
            }`}
            aria-hidden="true"
          />
        )}
      </div>

      {!canPlay && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <p className="leading-relaxed">
            {descriptor.description} Player controls will activate automatically
            once a protected streaming endpoint is connected.
          </p>
        </div>
      )}

      {audioError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <p>{audioError}</p>
        </div>
      )}
    </div>
  );
}
