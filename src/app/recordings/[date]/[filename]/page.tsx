import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  FileAudio,
  HardDrive,
  Server,
  ShieldAlert,
} from "lucide-react";
import { AudioPlayer } from "@/components/AudioPlayer";
import { RecordingNotice } from "@/components/RecordingNotice";
import {
  DataSourceBadge,
  PlaybackStatusBadge,
} from "@/components/StatusBadge";
import {
  formatBytes,
  formatDisplayDate,
} from "@/lib/format";
import { fetchRecordingByKey } from "@/lib/recordings-service";
import { sanitizeSessionToken, SESSION_COOKIE_NAME } from "@/lib/security";

export const dynamic = "force-dynamic";

interface RecordingDetailsPageProps {
  params: Promise<{
    date: string;
    filename: string;
  }>;
}

export async function generateMetadata({
  params,
}: RecordingDetailsPageProps): Promise<Metadata> {
  const { date, filename } = await params;
  return {
    title: `${decodeURIComponent(filename)} (${decodeURIComponent(date)})`,
    description: "Classroom audio recording details and playback.",
  };
}

export default async function RecordingDetailsPage({
  params,
}: RecordingDetailsPageProps) {
  const cookieStore = await cookies();
  const session = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  if (!session) {
    redirect("/login");
  }

  const rawParams = await params;
  const date = decodeURIComponent(rawParams.date);
  const filename = decodeURIComponent(rawParams.filename);

  const result = await fetchRecordingByKey(date, filename, session);

  if (result.unauthorized) {
    redirect("/login");
  }

  if (result.invalidParams) {
    notFound();
  }

  if (result.error) {
    return (
      <div className="space-y-6">
        <Link
          href="/recordings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to recordings
        </Link>
        <RecordingNotice error={result.error} />
      </div>
    );
  }

  if (!result.recording) {
    notFound();
  }

  const { recording } = result;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/recordings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to recordings
        </Link>

        <div className="flex items-center gap-2">
          <DataSourceBadge source={result.source} />
          <PlaybackStatusBadge status={recording.playbackStatus} />
        </div>
      </div>

      {/* Main Details Card */}
      <section className="card-surface p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <FileAudio className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
                Classroom Recording
              </p>
              <h1 className="mt-1 break-all text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {recording.filename}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {formatDisplayDate(recording.date)}
                {recording.recordedTime ? ` • Started around ${recording.recordedTime}` : ""}
              </p>
            </div>
          </div>
        </div>

        {/* Audio Player */}
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Audio playback
          </h2>
          <AudioPlayer recording={recording} />
        </div>

        {/* Metadata Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Date
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {recording.date}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Parsed Start Time
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {recording.recordedTime ?? "Not in filename"}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <HardDrive className="h-3.5 w-3.5" />
              File Size
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 tabular-nums">
              {formatBytes(recording.sizeBytes)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Server className="h-3.5 w-3.5" />
              Format
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {recording.format}
            </p>
          </div>
        </div>
      </section>

      {/* Integration & Access Notice */}
      <section className="card-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1.5 text-sm">
            <h2 className="font-semibold text-slate-900">
              Protected delivery &amp; playback integration status
            </h2>
            <p className="leading-relaxed text-slate-600">
              This frontend never reads server files directly and does not
              invent audio URLs. Once your Debian 13 FastAPI backend exposes an
              authenticated streaming endpoint, connect it inside{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                src/app/api/recordings/stream/route.ts
              </code>{" "}
              and enable{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                CLASSROOM_AUDIO_PLAYBACK_ENABLED=true
              </code>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
