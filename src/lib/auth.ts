import "server-only";

/**
 * Security & Access Architecture Boundary
 * --------------------------------------
 * This platform is intended for a private classroom, NOT the general public.
 *
 * IMPORTANT: Real authentication, session verification, role-based access control,
 * and admin approval are NOT YET IMPLEMENTED on the Debian 13 FastAPI backend.
 * This module intentionally does NOT implement fake login logic so there is zero
 * illusion of security.
 *
 * Before real classmates use this platform, implement:
 * 1. Student authentication (e.g., Auth.js / Clerk / FastAPI OAuth2 + signed HTTP-only cookies).
 * 2. Role-based access control (student vs. teacher/admin).
 * 3. Server-side approval flag on each recording so unapproved files are never listed or streamed.
 * 4. Short-lived signed URLs or authenticated streaming proxy for audio delivery.
 */

export type UserRole = "student" | "teacher" | "admin";

export interface AuthSession {
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  classId: string;
}

export interface AccessPolicyStatus {
  authenticationImplemented: false;
  approvalWorkflowImplemented: false;
  protectedStreamingImplemented: false;
  note: string;
}

export function getAccessPolicyStatus(): AccessPolicyStatus {
  return {
    authenticationImplemented: false,
    approvalWorkflowImplemented: false,
    protectedStreamingImplemented: false,
    note: "Private classroom access controls must be implemented in the backend before sharing real recordings with classmates.",
  };
}

/**
 * Future integration point for server-side session lookup.
 * Currently returns `null` because authentication is not configured yet.
 */
export async function getCurrentSession(): Promise<AuthSession | null> {
  return null;
}
