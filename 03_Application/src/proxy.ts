import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

/**
 * Coarse, optimistic route guard (JWT only, no DB access).
 * Role rules live in authConfig.callbacks.authorized; every page and API
 * re-checks the user against the database on the server.
 */
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  matcher: [
    "/carrier/:path*",
    "/routes/:path*",
    "/shipper/:path*",
    "/admin/:path*",
    "/loads/:path*",
    "/vehicle-listings/:path*",
    "/offers/:path*",
    "/shipments/:path*",
    "/notifications/:path*",
  ],
};
