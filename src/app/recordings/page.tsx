import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { fetchRecordings } from "@/lib/recordings-service";
import { sanitizeSessionToken, SESSION_COOKIE_NAME } from "@/lib/security";
import { RecordingsBrowser } from "@/components/RecordingsBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recordings",
  description: "Browse, search, and filter approved classroom audio recordings.",
};

export default async function RecordingsPage() {
  const cookieStore = await cookies();
  const session = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  if (!session) redirect("/login");
  const result = await fetchRecordings(session);
  if (result.unauthorized) redirect("/login");

  return (
    <RecordingsBrowser
      recordings={result.recordings}
      source={result.source}
      notice={result.notice}
      error={result.error}
    />
  );
}
