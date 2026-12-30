import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TeacherDashboard } from "@/components/TeacherDashboard";
import { sanitizeSessionToken, SESSION_COOKIE_NAME } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function TeacherPage() {
  const cookieStore = await cookies();
  const session = sanitizeSessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  if (!session) {
    redirect("/teacher/login");
  }

  return (
    <div className="px-4 py-8 sm:px-6">
      <TeacherDashboard />
    </div>
  );
}
