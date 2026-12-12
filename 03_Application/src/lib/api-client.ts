import type { ApiErrorBody } from "@/server/http";

/** Tarayıcı tarafı JSON API sarmalayıcısı. */
export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody["error"],
  ) {
    super(body.message);
    this.name = "ApiClientError";
  }
}

const UNREADABLE: ApiErrorBody["error"] = { code: "UNREADABLE", message: "İşlem başarısız oldu." };

export async function apiFetch<T = unknown>(
  url: string,
  options: { method?: "GET" | "POST" | "PATCH"; body?: unknown } = {},
): Promise<T> {
  const hasBody = options.body !== undefined;
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiClientError(response.status, data?.error ?? UNREADABLE);
  return data as T;
}

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.";

export const errorFields = (error: unknown): Record<string, string[]> =>
  error instanceof ApiClientError ? (error.body.fields ?? {}) : {};
