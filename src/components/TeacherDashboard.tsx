"use client";

import { useEffect, useState } from "react";

interface PendingRecording {
  id: number;
  filename: string;
  size_bytes: number;
  recorded_at?: string;
}

export function TeacherDashboard() {
  const [recordings, setRecordings] = useState<PendingRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  async function loadRecordings() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/teacher/recordings/pending", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load pending recordings.");
      }

      setRecordings(data.recordings ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function approve(id: number) {
    setBusyId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/teacher/recordings/${id}/approve`, {
        method: "POST",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Approval failed.");
      }

      setRecordings((items) => items.filter((item) => item.id !== id));
      setMessage(`Recording ${id} approved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    void loadRecordings();
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-medium text-indigo-600">Teacher workspace</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Pending recordings
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Review recordings before making them available to students.
        </p>
      </header>

      {error && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {message && (
        <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</p>
      )}

      {loading ? (
        <p className="text-slate-600">Loading recordings...</p>
      ) : recordings.length === 0 ? (
        <section className="rounded-2xl border bg-white p-8 text-center">
          <h2 className="font-semibold text-slate-900">No pending recordings</h2>
          <p className="mt-2 text-sm text-slate-600">
            All submitted recordings have been reviewed.
          </p>
        </section>
      ) : (
        <section className="space-y-3">
          {recordings.map((recording) => (
            <article
              key={recording.id}
              className="flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h2 className="font-semibold text-slate-900">
                  {recording.filename}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recording ID: {recording.id} ·{" "}
                  {(recording.size_bytes / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>

              <button
                onClick={() => approve(recording.id)}
                disabled={busyId !== null}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busyId === recording.id ? "Approving..." : "Approve"}
              </button>
            </article>
          ))}
        </section>
      )}

      <button
        onClick={() => void loadRecordings()}
        disabled={loading || busyId !== null}
        className="rounded-xl border px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
      >
        Refresh list
      </button>
    </main>
  );
}
