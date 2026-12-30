import { AlertTriangle, Info } from "lucide-react";

export function RecordingNotice({
  notice,
  error,
}: {
  notice?: string | null;
  error?: string | null;
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3.5 text-sm text-rose-800"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <div>
          <p className="font-medium text-rose-900">
            Unable to load recordings from backend
          </p>
          <p className="mt-0.5 text-rose-700">{error}</p>
        </div>
      </div>
    );
  }

  if (!notice) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
      <p className="leading-relaxed">{notice}</p>
    </div>
  );
}
