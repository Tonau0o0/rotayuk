import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { homePathForRole } from "@/auth.config";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/domain/types";
import type { Actor } from "./actor";
import { forbidden, unauthorized } from "./errors";

export interface CurrentUser extends Actor {
  name: string;
  email: string;
}

/**
 * Resolves the signed-in user from the session AND the database, so that
 * deactivated or deleted accounts lose access immediately even with a valid JWT.
 * Memoized per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, name: true, email: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, role: user.role, name: user.name, email: user.email };
});

/** API guard: throws 401/403 AppErrors (handled by apiHandler). */
export async function requireApiUser(roles?: ReadonlyArray<Role>): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  if (roles && !roles.includes(user.role)) throw forbidden();
  return user;
}

/** Page guard: redirects to login, or to the user's home page on role mismatch. */
export async function requirePageUser(roles?: ReadonlyArray<Role>, callbackUrl?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login");
  }
  if (roles && !roles.includes(user.role)) redirect(homePathForRole(user.role));
  return user;
}
