"use client";

import { useState, type ReactNode } from "react";
import type { ZodType } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { apiFetch, errorFields, errorMessage } from "@/lib/api-client";
import { fieldErrors } from "@/lib/validation/issues";

type FieldErrors = Record<string, string[]>;

interface ApiFormOptions<T, B> {
  /** Sunucuyla aynı Zod şeması; istek gönderilmeden önce istemcide çalışır. */
  schema: ZodType;
  url: string;
  method?: "POST" | "PATCH";
  toBody: (form: FormData) => B;
  onSuccess: (result: T, body: B) => void | Promise<void>;
}

/** Form gönderimi: istemci doğrulaması → API → alan bazlı hata gösterimi. */
export function useApiForm<T = unknown, B = unknown>({ schema, url, method = "POST", toBody, onSuccess }: ApiFormOptions<T, B>) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(form: FormData) {
    const body = toBody(form);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError("Lütfen işaretli alanları düzeltin.");
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    try {
      await onSuccess(await apiFetch<T>(url, { method, body }), body);
    } catch (e) {
      setErrors(errorFields(e));
      setFormError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  const onSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(new FormData(event.currentTarget, event.nativeEvent.submitter));
  };

  return { errors, formError, pending, onSubmit };
}

export function FormError({ message }: Readonly<{ message: string | null }>) {
  if (!message) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

interface FieldProps {
  /** Girdinin `id` değeri; hata öğesi `<id>-error` olur. */
  id: string;
  label: string;
  errors?: string[];
  hint?: string;
  children: ReactNode;
}

export function Field({ id, label, errors, hint, children }: Readonly<FieldProps>) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {errors?.[0] && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {errors[0]}
        </p>
      )}
    </div>
  );
}

/** Boş metni "değer yok", aksi halde sayı olarak verir. */
export const numberOrUndefined = (value: FormDataEntryValue | null) => (value ? Number(value) : undefined);
