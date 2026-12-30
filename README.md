# Classroom Audio Learning Platform

A clean, responsive Next.js (App Router) frontend for a private classroom learning platform. It helps classmates revisit approved classroom audio recordings after school, deployed on **Vercel** and backed by a self-hosted **Debian 13 FastAPI server**.

> **Privacy & Approval Notice:** Classroom recordings must only be collected and shared with appropriate school approval and participant permission. This platform is designed for a private class, not the general public. Authentication, role-based access, approval gating, and protected audio streaming are **not yet implemented** on the backend and must be completed before opening access to real classmates.

---

## Tech Stack

- **Next.js 15 (App Router)** & **React 19**
- **TypeScript** (`strict: true`)
- **Tailwind CSS v3**
- **Lucide React** icons
- **Vercel** deployment ready

---

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── src/
    ├── app/
    │   ├── about/
    │   │   └── page.tsx                       # Platform purpose, architecture & roadmap
    │   ├── api/
    │   │   ├── health/
    │   │   │   └── route.ts                   # Server-side proxy for GET /health
    │   │   ├── recordings/
    │   │   │   ├── route.ts                   # Server-side proxy for GET /recordings
    │   │   │   └── stream/
    │   │   │       └── route.ts               # Future audio proxy (currently 501)
    │   ├── recordings/
    │   │   ├── [date]/
    │   │   │   └── [filename]/
    │   │   │       └── page.tsx               # Recording details & player
    │   │   └── page.tsx                       # Recordings browser (filter/sort/player)
    │   ├── error.tsx                          # Error boundary
    │   ├── globals.css
    │   ├── layout.tsx                         # Root layout with Inter font & AppShell
    │   ├── loading.tsx                        # Route loading skeleton
    │   ├── not-found.tsx                      # 404 page
    │   └── page.tsx                           # Dashboard
    ├── components/
    │   ├── AppShell.tsx                       # Desktop sidebar + mobile nav drawer
    │   ├── AudioPlayer.tsx                    # Reusable HTML5 player & pending state
    │   ├── DashboardClient.tsx                # Dashboard interactive search & lists
    │   ├── RecordingNotice.tsx                # Mock/fallback/error alert banner
    │   ├── RecordingsBrowser.tsx              # Recordings search, date filter, sort & player
    │   └── StatusBadge.tsx                    # Playback & data-source badges
    ├── lib/
    │   ├── audio-playback.ts                  # Clean playback adapter layer
    │   ├── auth.ts                            # Architectural boundary for future auth
    │   ├── config.ts                          # Server-only env var reader
    │   ├── format.ts                          # Validation & formatting helpers
    │   ├── mock-data.ts                       # Sample FastAPI-shaped recordings
    │   └── recordings-service.ts              # Server-side FastAPI client & normalizer
    └── types/
        └── recordings.ts                      # TypeScript API & UI types
```

---

## Local Development

1. **Install Node.js 20+ (LTS)** if not already installed on your machine.
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   By default, `.env.example` sets `CLASSROOM_USE_MOCK_DATA=true` so you can preview the full UI immediately without exposing or connecting the Debian backend.
4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. **Connect to your local FastAPI backend (optional):**
   If your Debian 13 FastAPI server is reachable at `http://127.0.0.1:8000`, update `.env.local`:
   ```env
   CLASSROOM_API_BASE_URL=http://127.0.0.1:8000
   CLASSROOM_USE_MOCK_DATA=false
   CLASSROOM_ALLOW_MOCK_FALLBACK=false
   ```
6. **Type-check, lint, and build:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the **Vercel Dashboard**.
3. Framework preset is automatically detected as **Next.js**.
4. Configure Environment Variables in **Project Settings → Environment Variables**:
   - `CLASSROOM_API_BASE_URL` — **HTTPS** URL of your backend reverse proxy or secure tunnel (e.g., Cloudflare Tunnel, Tailscale Funnel, or Nginx with TLS). *Do not use `http://127.0.0.1:8000` on Vercel because Vercel serverless functions cannot reach your server's loopback address.*
   - `CLASSROOM_API_KEY` — (Optional future) server-to-server secret token.
   - `CLASSROOM_USE_MOCK_DATA` — `true` while previewing the UI, `false` once the backend is securely connected.
   - `CLASSROOM_ALLOW_MOCK_FALLBACK` — keep `false` in production so real backend outages are visible instead of silently showing sample data.
   - `CLASSROOM_AUDIO_PLAYBACK_ENABLED` — keep `false` until your backend exposes a real authenticated streaming endpoint.
5. **Deploy.** All backend requests happen server-side inside Next.js Server Components and Route Handlers; secrets are never sent to the browser.

---

## Current Backend Integration

Currently integrated FastAPI endpoints:
- `GET /health` → proxied server-side via `GET /api/health`
- `GET /recordings` → proxied server-side via `GET /api/recordings`

Expected `GET /recordings` response shape:
```json
{
  "count": 3,
  "recordings": [
    {
      "date": "2026-12-25",
      "filename": "13-22-56.aac",
      "size_bytes": 190864
    }
  ]
}
```

Empty (`size_bytes <= 0`) or malformed entries are filtered out automatically. The frontend never accesses `/srv/classroom/recordings/` directly.

---

## Backend Endpoints Still Needed

1. **Authenticated audio streaming endpoint** (with HTTP `Range` request support for seeking, proper `Content-Type: audio/aac`, and strict path validation so users cannot traverse directories).
2. **Authentication & session endpoints** (e.g., login/logout/session verification or OAuth2/OIDC integration).
3. **Recording metadata & approval endpoint** (storing approval status, optional lesson title/subject, uploader/teacher, and duration so only approved lessons are listed).
4. **Admin moderation endpoints** (approve, hide, or delete recordings, restricted to `teacher`/`admin` roles).
5. **Server-to-server auth header verification** (so Vercel's server layer is the only caller permitted to query the FastAPI backend).

Once the streaming endpoint exists, wire it into:
- `src/app/api/recordings/stream/route.ts`
- `src/lib/audio-playback.ts`
- And set `CLASSROOM_AUDIO_PLAYBACK_ENABLED=true`.

---

## Security Work Required Before Real Classmates Use It

- **Student authentication:** Add real sign-in (e.g., Auth.js, school SSO, or FastAPI signed HTTP-only sessions). Do not deploy unauthenticated access to a real classroom archive.
- **Role-based authorization:** Enforce `student`, `teacher`, and `admin` permissions on every API route and server component.
- **Approval gate:** Ensure unapproved recordings are excluded at the backend database/API level—not merely hidden in React.
- **Protected audio delivery:** Stream audio through an authenticated endpoint or short-lived signed URLs; never expose `/srv/classroom/recordings/` as a public directory listing.
- **Network hardening:** Keep FastAPI bound to `127.0.0.1:8000` behind TLS + authenticated reverse proxy/tunnel, with rate limiting and request logging.
- **Consent & retention:** Obtain school/teacher/student approval and establish a clear retention policy before recording and sharing lessons.
