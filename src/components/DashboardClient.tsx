"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FileAudio,
  HardDrive,
  Headphones,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatBytes,
  formatDisplayDate,
  formatShortDate,
} from "@/lib/format";
import type { DataSource, Recording } from "@/types/recordings";
import { RecordingNotice } from "@/components/RecordingNotice";
import {
  DataSourceBadge,
  PlaybackStatusBadge,
} from "@/components/StatusBadge";

interface DashboardClientProps {
  recordings: Recording[];
  source: DataSource;
  notice: string | null;
  error: string | null;
}

export function DashboardClient({
  recordings,
  source,
  notice,
  error,
}: DashboardClientProps) {
  const [query, setQuery] = useState("");

  const filteredRecordings = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return recordings;
    return recordings.filter(
      (item) =>
        item.filename.toLowerCase().includes(normalized) ||
        item.date.toLowerCase().includes(normalized)
    );
  }, [recordings, query]);

  const recentLessons = useMemo(() => recordings.slice(0, 4), [recordings]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Recording[]>();
    for (const item of filteredRecordings) {
      const existing = map.get(item.date);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.date, [item]);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredRecordings]);

  const uniqueDatesCount = useMemo(
    () => new Set(recordings.map((item) => item.date)).size,
    [recordings]
  );

  const totalSizeBytes = useMemo(
    () => recordings.reduce((sum, item) => sum + item.sizeBytes, 0),
    [recordings]
  );

  const latestDate = recordings[0]?.date ?? null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              After-School Study Hub
            </span>
            <DataSourceBadge source={source} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back to your classroom archive
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            Revisit approved classroom audio lessons organized by date. Search
            by filename or jump straight into the most recent recordings.
          </p>
        </div>

        <Link
          href="/recordings"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-indigo-200 transition-colors hover:bg-indigo-700"
        >
          <Headphones className="h-4 w-4" />
          Browse all recordings
        </Link>
      </header>

      <RecordingNotice notice={notice} error={error} />

      {/* Summary Stats */}
      <section
        aria-label="Library summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Available Recordings
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileAudio className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {recordings.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Non-empty files indexed from API
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Class Dates
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {uniqueDatesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latestDate ? `Latest: ${formatShortDate(latestDate)}` : "No dates yet"}
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Audio Size
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <HardDrive className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatBytes(totalSizeBytes)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Stored on Debian 13 server
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Playback Status
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Headphones className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-lg font-semibold text-slate-900">
            {recordings.some((r) => r.playbackStatus === "available")
              ? "Streaming Ready"
              : "Backend Pending"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Metadata live; audio route planned
          </p>
        </div>
      </section>

      {/* Quick Access: Recently Added Lessons */}
      <section aria-labelledby="recent-lessons-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="recent-lessons-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Recently added lessons
          </h2>
          <Link
            href="/recordings"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentLessons.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <FileAudio className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              No recordings available yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approved lessons will appear here once indexed by the backend API.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recentLessons.map((recording) => (
              <Link
                key={recording.id}
                href={recording.detailsHref}
                className="card-surface group flex flex-col justify-between p-5 transition-all hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <FileAudio className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                        {recording.filename}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatShortDate(recording.date)}
                        {recording.recordedTime
                          ? ` • ${recording.recordedTime}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <PlaybackStatusBadge status={recording.playbackStatus} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="tabular-nums">
                    {recording.format} • {formatBytes(recording.sizeBytes)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-indigo-600">
                    Open details
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Search + Recordings Grouped by Date */}
      <section aria-labelledby="grouped-recordings-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="grouped-recordings-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Recordings by date
            </h2>
            <p className="text-xs text-slate-500">
              Showing {filteredRecordings.length} of {recordings.length}{" "}
              available recordings
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by filename or date..."
              aria-label="Search recordings"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {groupedByDate.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <Search className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              No matching recordings found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different filename or clear the search filter.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(([date, items]) => (
              <div key={date} className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-indigo-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {formatDisplayDate(date)}
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {items.length} {items.length === 1 ? "recording" : "recordings"}
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.detailsHref}
                        className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileAudio className="h-4 w-4 shrink-0 text-slate-400" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {item.filename}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.recordedTime ?? item.date} •{" "}
                              {formatBytes(item.sizeBytes)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-start sm:self-center">
                          <PlaybackStatusBadge status={item.playbackStatus} />
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
