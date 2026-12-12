import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { homePathForRole } from "@/auth.config";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/server/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Giriş yap" };

/**
 * Open-redirect protection: keep only the path + query of the callback URL
 * (the proxy sends absolute URLs), so the redirect always stays on this site.
 */
function safeCallbackUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) return undefined;
  try {
    const url = new URL(value, "https://placeholder.local");
    const path = `${url.pathname}${url.search}`;
    return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/login") ? path : undefined;
  } catch {
    return undefined;
  }
}

export default async function LoginPage({ searchParams }: Readonly<PageProps<"/login">>) {
  const user = await getCurrentUser();
  const { callbackUrl } = await searchParams;
  const safeUrl = safeCallbackUrl(callbackUrl);
  if (user) redirect(safeUrl ?? homePathForRole(user.role));

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Giriş yap</CardTitle>
          <CardDescription>E-posta adresiniz ve parolanızla giriş yapın.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LoginForm callbackUrl={safeUrl} />
          <p className="text-center text-sm text-muted-foreground">
            Hesabınız yok mu?{" "}
            <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
              Kayıt olun
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
