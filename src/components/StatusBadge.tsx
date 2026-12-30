import { CheckCircle2, Clock, AlertCircle, Database } from "lucide-react";
import type { DataSource, PlaybackStatus } from "@/types/recordings";

export function PlaybackStatusBadge({ status }: { status: PlaybackStatus }) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Ready to play
      </span>
    );
  }

  if (status === "backend_pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200/80">
        <Clock className="h-3.5 w-3.5" />
        Audio pending
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
      <AlertCircle className="h-3.5 w-3.5" />
      Unavailable
    </span>
  );
}

export function DataSourceBadge({ source }: { source: DataSource }) {
  if (source === "backend") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
        <Database className="h-3 w-3" />
        Live backend
      </span>
    );
  }

  if (source === "mock_fallback") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200/80">
        <Database className="h-3 w-3" />
        Fallback data
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
      <Database className="h-3 w-3" />
      Mock preview
    </span>
  );
}
