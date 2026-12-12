"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { homePathForRole } from "@/auth.config";
import { Field, FormError, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerSchema, type RegisterInput } from "@/lib/validation/schemas";

const ROLE_OPTIONS = [
  { value: "SHIPPER", title: "Yük Sahibiyim", text: "Yük ilanı açıp araç bulmak istiyorum." },
  { value: "CARRIER", title: "Taşıyıcıyım", text: "Aracımla yük taşımak istiyorum." },
] as const;

export function RegisterForm({ defaultRole }: Readonly<{ defaultRole?: RegisterInput["role"] }>) {
  const router = useRouter();
  const { errors, formError, pending, onSubmit } = useApiForm<unknown, RegisterInput>({
    schema: registerSchema,
    url: "/api/register",
    // Alanlar gönderimden önce registerSchema ile doğrulanır.
    toBody: (form) => Object.fromEntries(form) as unknown as RegisterInput,
    onSuccess: async (_, { email, password, role }) => {
      const result = await signIn("credentials", { email, password, redirect: false });
      router.replace(result?.error ? "/login" : homePathForRole(role));
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={formError} />
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-medium">Rolünüz</legend>
        {ROLE_OPTIONS.map((o) => (
          <label key={o.value} className="flex cursor-pointer gap-3 rounded-xl border p-3 hover:bg-muted has-checked:border-primary has-checked:bg-primary/5">
            <input type="radio" name="role" value={o.value} defaultChecked={defaultRole === o.value} className="mt-1" />
            <span>
              <span className="block text-sm font-medium">{o.title}</span>
              <span className="block text-xs text-muted-foreground">{o.text}</span>
            </span>
          </label>
        ))}
        {errors.role && <p className="text-xs text-destructive">{errors.role[0]}</p>}
      </fieldset>
      <Field id="name" label="Ad soyad / Firma adı" errors={errors.name}>
        <Input id="name" name="name" autoComplete="name" />
      </Field>
      <Field id="email" label="E-posta" errors={errors.email}>
        <Input id="email" name="email" type="email" autoComplete="email" />
      </Field>
      <Field id="password" label="Parola" errors={errors.password} hint="En az 8 karakter; en az bir harf ve bir rakam.">
        <Input id="password" name="password" type="password" autoComplete="new-password" />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Kaydediliyor…" : "Kayıt ol"}
      </Button>
    </form>
  );
}
