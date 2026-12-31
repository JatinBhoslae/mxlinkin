/**
 * Admin Role-Based Access Control
 * Checks the User.isAdmin field in the database for proper authorization.
 */
import { prisma } from '@/lib/db';

export async function isAdmin(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  });
  return user?.isAdmin === true;
}

/**
 * Helper that returns a 403 response if the user is not an admin.
 * Returns null if the user IS an admin (caller should proceed).
 */
export async function requireAdmin(userId: string) {
  const admin = await isAdmin(userId);
  if (!admin) {
    return { error: 'Forbidden — admin access required', status: 403 as const };
  }
  return null;
}
