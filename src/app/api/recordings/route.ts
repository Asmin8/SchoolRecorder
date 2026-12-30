import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { fetchRecordings } from "@/lib/recordings-service";
import { sanitizeSessionToken, SESSION_COOKIE_NAME } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const sessionCookie = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  if (!sessionCookie) {
    return NextResponse.json(
      { error: "Login required" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const result = await fetchRecordings(sessionCookie);

  if (result.unauthorized) {
    return NextResponse.json(
      { error: "Login required" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  if (result.error) {
    return NextResponse.json(
      { error: "Unable to load recordings" },
      { status: 502, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
