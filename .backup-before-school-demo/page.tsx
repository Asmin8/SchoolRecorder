import type { Metadata } from "next";
import { fetchRecordings } from "@/lib/recordings-service";
import { RecordingsBrowser } from "@/components/RecordingsBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recordings",
  description: "Browse, search, and filter approved classroom audio recordings.",
};

export default async function RecordingsPage() {
  const result = await fetchRecordings();

  return (
    <RecordingsBrowser
      recordings={result.recordings}
      source={result.source}
      notice={result.notice}
      error={result.error}
    />
  );
}
