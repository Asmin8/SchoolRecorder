import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchRecordings } from "@/lib/recordings-service";
import { sanitizeSessionToken, SESSION_COOKIE_NAME } from "@/lib/security";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const session = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  if (!session) redirect("/login");
  const result = await fetchRecordings(session);
  if (result.unauthorized) redirect("/login");

  return (
    <DashboardClient
      recordings={result.recordings}
      source={result.source}
      notice={result.notice}
      error={result.error}
    />
  );
}
