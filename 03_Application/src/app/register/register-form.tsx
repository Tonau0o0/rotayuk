"use client";

import { PackageIcon, TruckIcon } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { homePathForRole } from "@/auth.config";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiClientError, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type SelectableRole = "CARRIER" | "SHIPPER";

const ROLE_OPTIONS: { value: SelectableRole; title: string; text: string; icon: typeof TruckIcon }[] = [
  { value: "SHIPPER", title: "Yük Sahibiyim", text: "Yükümü taşıtmak için boş alan arıyorum.", icon: PackageIcon },
  { value: "CARRIER", title: "Taşıyıcıyım", text: "Aracımdaki boş alanı ilan etmek istiyorum.", icon: TruckIcon },
];

export function RegisterForm({ defaultRole }: { defaultRole?: SelectableRole }) {
  const router = useRouter();
  const [role, setRole] = useState<SelectableRole | undefined>(defaultRole);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    if (!role) {
      setError("Lütfen bir rol seçin.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const body = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      password: String(form.get("password") ?? ""),
      role,
    };

    setPending(true);
    try {
      await apiFetch("/api/register", { method: "POST", body });
      const result = await signIn("credentials", { email: body.email, password: body.password, redirect: false });
      if (!result || result.error) {
        router.replace("/login");
        return;
      }
      router.replace(role === "CARRIER" ? "/carrier/vehicles" : homePathForRole(role));
      router.refresh();
    } catch (e) {
      setPending(false);
      setError(errorMessage(e));
      if (e instanceof ApiClientError && e.fieldErrors) setFieldErrors(e.fieldErrors);
    }
  }

  const fieldError = (name: string) =>
    fieldErrors[name]?.[0] ? <p className="text-xs text-destructive">{fieldErrors[name][0]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-medium">Rolünüz</legend>
        {ROLE_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
              role === o.value ? "border-primary bg-primary/5" : "hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name="role"
              value={o.value}
              checked={role === o.value}
              onChange={() => setRole(o.value)}
              className="sr-only"
            />
            <o.icon className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-medium">{o.title}</span>
              <span className="block text-xs text-muted-foreground">{o.text}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor="name">{role === "CARRIER" ? "Ad soyad / Firma adı" : "Ad soyad"}</Label>
        <Input id="name" name="name" autoComplete="name" required minLength={2} />
        {fieldError("name")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="email">E-posta</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        {fieldError("email")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="phone">Telefon (opsiyonel)</Label>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" />
        {fieldError("phone")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">Şifre</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        <p className="text-xs text-muted-foreground">En az 8 karakter.</p>
        {fieldError("password")}
      </div>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Kaydediliyor..." : "Kayıt ol"}
      </Button>
    </form>
  );
}
