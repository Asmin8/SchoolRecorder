import { NextResponse } from "next/server";
import { checkBackendHealth } from "@/lib/recordings-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await checkBackendHealth();
  return NextResponse.json(result, {
    status: result.ok ? 200 : 503,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
