"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownUp,
  ArrowRight,
  Calendar,
  FileAudio,
  Headphones,
  Search,
  X,
} from "lucide-react";
import {
  formatBytes,
  formatDisplayDate,
  formatShortDate,
} from "@/lib/format";
import type { DataSource, Recording } from "@/types/recordings";
import { AudioPlayer } from "@/components/AudioPlayer";
import { RecordingNotice } from "@/components/RecordingNotice";
import {
  DataSourceBadge,
  PlaybackStatusBadge,
} from "@/components/StatusBadge";

interface RecordingsBrowserProps {
  recordings: Recording[];
  source: DataSource;
  notice: string | null;
  error: string | null;
}

export function RecordingsBrowser({
  recordings,
  source,
  notice,
  error,
}: RecordingsBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [activeId, setActiveId] = useState<string | null>(
    recordings[0]?.id ?? null
  );

  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(recordings.map((item) => item.date)));
    return dates.sort((a, b) => b.localeCompare(a));
  }, [recordings]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = recordings.filter((item) => {
      if (selectedDate !== "all" && item.date !== selectedDate) return false;
      if (q && !item.filename.toLowerCase().includes(q)) return false;
      return true;
    });

    const map = new Map<string, Recording[]>();
    for (const item of filtered) {
      const list = map.get(item.date);
      if (list) list.push(item);
      else map.set(item.date, [item]);
    }

    const sortedDates = Array.from(map.keys()).sort((a, b) =>
      sortOrder === "newest" ? b.localeCompare(a) : a.localeCompare(b)
    );

    return sortedDates.map((date) => {
      const items = [...(map.get(date) ?? [])].sort((a, b) =>
        sortOrder === "newest"
          ? b.filename.localeCompare(a.filename)
          : a.filename.localeCompare(b.filename)
      );
      const totalSizeBytes = items.reduce((sum, r) => sum + r.sizeBytes, 0);
      return { date, items, totalSizeBytes };
    });
  }, [recordings, searchQuery, selectedDate, sortOrder]);

  const filteredCount = useMemo(
    () => filteredGroups.reduce((sum, group) => sum + group.items.length, 0),
    [filteredGroups]
  );

  const activeRecording = useMemo(
    () => recordings.find((item) => item.id === activeId) ?? null,
    [recordings, activeId]
  );

  const hasFilters = searchQuery.trim() !== "" || selectedDate !== "all";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <DataSourceBadge source={source} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Recordings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse available classroom audio grouped by date. Empty or
            unavailable files are automatically excluded.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <ArrowDownUp className="h-4 w-4 text-slate-500" />
          {sortOrder === "newest" ? "Newest first" : "Oldest first"}
        </button>
      </header>

      <RecordingNotice notice={notice} error={error} />

      {/* Selected Recording Player */}
      {activeRecording && (
        <section aria-label="Active audio player" className="card-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Headphones className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {activeRecording.filename}
                </p>
                <p className="text-xs text-slate-500">
                  {formatShortDate(activeRecording.date)}
                  {activeRecording.recordedTime
                    ? ` • ${activeRecording.recordedTime}`
                    : ""}{" "}
                  • {formatBytes(activeRecording.sizeBytes)}
                </p>
              </div>
            </div>

            <Link
              href={activeRecording.detailsHref}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Recording details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <AudioPlayer recording={activeRecording} />
        </section>
      )}

      {/* Filters Toolbar */}
      <section
        aria-label="Filter recordings"
        className="card-surface flex flex-col gap-3 p-4 md:flex-row md:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by filename (e.g. 13-22-56.aac)..."
            aria-label="Search recordings by filename"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-9 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear filename search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 sm:w-48"
            >
              <option value="all">All dates</option>
              {availableDates.map((date) => (
                <option key={date} value={date}>
                  {formatShortDate(date)}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedDate("all");
              }}
              className="inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Results Summary */}
      <p className="text-xs font-medium text-slate-500">
        Showing {filteredCount} {filteredCount === 1 ? "recording" : "recordings"}{" "}
        across {filteredGroups.length}{" "}
        {filteredGroups.length === 1 ? "date" : "dates"}
      </p>

      {/* Grouped List */}
      {filteredGroups.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <FileAudio className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-sm font-semibold text-slate-800">
            No recordings match your view
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {recordings.length === 0
              ? "No non-empty recordings are currently available from the API."
              : "Adjust your filename search or select a different date."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredGroups.map((group) => (
            <section key={group.date} className="card-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    {formatDisplayDate(group.date)}
                  </h2>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "file" : "files"} •{" "}
                  {formatBytes(group.totalSizeBytes)}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((recording) => {
                  const isSelected = recording.id === activeId;
                  return (
                    <div
                      key={recording.id}
                      className={`flex flex-col gap-3 px-5 py-4 transition-colors lg:flex-row lg:items-center lg:justify-between ${
                        isSelected ? "bg-indigo-50/40" : "hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <FileAudio className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">
                          <Link
                            href={recording.detailsHref}
                            className="block truncate text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {recording.filename}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span>{recording.date}</span>
                            {recording.recordedTime && (
                              <span>{recording.recordedTime}</span>
                            )}
                            <span className="tabular-nums">
                              {formatBytes(recording.sizeBytes)}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                              {recording.format}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                        <PlaybackStatusBadge status={recording.playbackStatus} />

                        <button
                          type="button"
                          onClick={() => setActiveId(recording.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                          }`}
                        >
                          {isSelected ? "Loaded in player" : "Load player"}
                        </button>

                        <Link
                          href={recording.detailsHref}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
