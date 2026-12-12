import NextAuth from "next-auth";
import type { NextFetchEvent, NextRequest } from "next/server";
import { authConfig } from "@/auth.config";

/**
 * Coarse, optimistic route guard (JWT only, no DB access).
 * Role rules live in authConfig.callbacks.authorized; every page and API
 * re-checks the user against the database on the server.
 */
const { auth } = NextAuth(authConfig);
const guard = auth as unknown as (request: NextRequest, event: NextFetchEvent) => Promise<Response | undefined>;

const SESSION_COOKIE = /^(__Secure-)?authjs\.session-token/;

/**
 * BUG-01: Auth.js her yanıtta oturum çerezini yeniler. Çıkıştan önce başlamış bir ön-yükleme
 * yanıtı, silinen çerezi geri yazıp oturumu diriltiyordu. Çerezi yalnız giriş ve çıkış yazar;
 * bunun karşılığında oturum süresi kaymaz, girişten 7 gün sonra dolar.
 */
export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const response = await guard(request, event);
  if (!response) return response;
  const cookies = response.headers.getSetCookie();
  response.headers.delete("set-cookie");
  for (const cookie of cookies) if (!SESSION_COOKIE.test(cookie)) response.headers.append("set-cookie", cookie);
  return response;
}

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
