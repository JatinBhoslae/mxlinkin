import type { Session } from "next-auth";

/**
 * Check if session user is admin
 */
export function isAdminSession(session?: Session | null): boolean {
  return session?.user?.isAdmin === true;
}

/**
 * Authorize admin access - returns error response if not admin
 */
export function authorizeAdmin(session?: Session | null) {
  if (!session?.user?.id) {
    return { error: "Unauthorized", status: 401 };
  }
  
  if (!isAdminSession(session)) {
    return { error: "Forbidden - Admin access required", status: 403 };
  }
  
  return null;
}
