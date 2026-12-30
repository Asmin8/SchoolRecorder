import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Server,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "How the Classroom Audio Learning Platform helps classmates revisit approved lessons safely.",
};

const SECURITY_CHECKLIST = [
  {
    title: "Student authentication",
    description:
      "Verify classmate identity with signed HTTP-only sessions before returning recordings or audio streams.",
    status: "Planned",
  },
  {
    title: "Role-based access control",
    description:
      "Separate student playback permissions from teacher/admin management actions.",
    status: "Planned",
  },
  {
    title: "Admin approval workflow",
    description:
      "Ensure each recording is explicitly approved by a teacher or school administrator before appearing in the student library.",
    status: "Planned",
  },
  {
    title: "Protected audio delivery",
    description:
      "Stream approved audio files through an authenticated backend endpoint with Range-request support and no public directory listing.",
    status: "Planned",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          <BookOpen className="h-3.5 w-3.5" />
          About the platform
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Helping classmates revisit approved classroom lessons
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          This learning platform provides a clean, distraction-free place for
          students in our class to review approved classroom audio recordings
          after school—whether catching up after an absence or revisiting key
          explanations before exams.
        </p>
      </header>

      {/* Permission & Ethics Banner */}
      <section className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          <div>
            <h2 className="text-sm font-semibold text-indigo-950">
              School approval &amp; privacy first
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-indigo-900/90">
              Classroom recordings should only be captured, stored, and shared
              with appropriate school approval and participant permission. This
              platform is designed strictly for a private class, not the general
              public.
            </p>
          </div>
        </div>
      </section>

      {/* Architecture Cards */}
      <section aria-labelledby="architecture-heading" className="space-y-4">
        <h2
          id="architecture-heading"
          className="text-lg font-semibold text-slate-900"
        >
          System architecture
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="card-surface p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              1. Next.js Frontend (Vercel)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Responsive App Router UI built with TypeScript and Tailwind CSS.
              The browser never touches server files or database credentials.
            </p>
          </div>

          <div className="card-surface p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              2. Server-Side API Layer
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Next.js route handlers and server components communicate with your
              backend using server-only environment variables and validate all
              inputs.
            </p>
          </div>

          <div className="card-surface p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Server className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              3. Debian 13 FastAPI Backend
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Currently exposes{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                GET /health
              </code>{" "}
              and{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                GET /recordings
              </code>{" "}
              for classroom recordings stored privately on the server.
            </p>
          </div>
        </div>
      </section>

      {/* Current vs Planned */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Implemented in this frontend
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              Dashboard with summary metrics, recent lessons, and live search.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              Recordings library grouped by date with search, date filter, and
              sorting.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              Server-side FastAPI integration with mock-data preview mode.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              Reusable audio player UI cleanly separated from the pending stream
              endpoint.
            </li>
          </ul>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Clock className="h-4 w-4 text-amber-600" />
            Required before opening to classmates
          </div>
          <ul className="mt-4 space-y-3">
            {SECURITY_CHECKLIST.map((item) => (
              <li
                key={item.title}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200/80">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/recordings"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          Browse recordings
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
