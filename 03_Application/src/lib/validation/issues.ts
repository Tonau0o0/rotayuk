import type { ZodError } from "zod";

/** Zod sorunlarını alan adına göre gruplar; istemci formu ve API yanıtı aynı biçimi kullanır. */
export function fieldErrors(error: ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return fields;
}
