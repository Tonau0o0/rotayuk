import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { homePathForRole } from "@/auth.config";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/server/session";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Kayıt ol" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const user = await getCurrentUser();
  if (user) redirect(homePathForRole(user.role));
  const { role } = await searchParams;

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Kayıt ol</CardTitle>
          <CardDescription>Platformu nasıl kullanacağınızı seçin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <RegisterForm defaultRole={role === "CARRIER" ? "CARRIER" : role === "SHIPPER" ? "SHIPPER" : undefined} />
          <p className="text-center text-sm text-muted-foreground">
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
              Giriş yapın
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
