import type { NextAuthConfig } from "next-auth";
import { ROLES, type Role } from "@/lib/domain/types";

/** Route prefix → roles allowed to open it. Checked in proxy AND again on the server. */
export const PROTECTED_ROUTES: ReadonlyArray<{ prefix: string; roles: ReadonlyArray<Role> }> = [
  { prefix: "/carrier", roles: ["CARRIER"] },
  { prefix: "/routes", roles: ["CARRIER"] },
  { prefix: "/shipper", roles: ["SHIPPER"] },
  { prefix: "/admin", roles: ["ADMIN"] },
  ...["/loads", "/vehicle-listings", "/offers", "/shipments", "/notifications"].map((prefix) => ({ prefix, roles: ROLES })),
];

export function homePathForRole(role: Role): string {
  switch (role) {
    case "CARRIER":
      return "/loads";
    case "SHIPPER":
      return "/shipper/loads";
    case "ADMIN":
      return "/admin";
  }
}

function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as ReadonlyArray<string>).includes(value);
}

/**
 * Edge-safe Auth.js config (no database / bcrypt imports).
 * Shared by the proxy and the full server config in src/auth.ts.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const rule = PROTECTED_ROUTES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
      if (!rule) return true;

      const user = auth?.user;
      if (!user) return false; // → redirect to /login?callbackUrl=...

      if (!rule.roles.includes(user.role)) {
        return Response.redirect(new URL(homePathForRole(user.role), request.nextUrl));
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.id === "string" && isRole(token.role)) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
