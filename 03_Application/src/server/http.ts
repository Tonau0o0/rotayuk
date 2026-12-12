import { ZodError, type ZodType } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { DomainError } from "@/lib/domain/errors";
import { AppError, badRequest, DOMAIN_ERROR_STATUS } from "./errors";

/** SRS Bölüm 7: tüm hatalar bu tek yapıyla döner. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
    details?: Readonly<Record<string, unknown>>;
  };
}

export const json = <T>(data: T, status = 200): Response => Response.json(data, { status });

const errorResponse = (status: number, error: ApiErrorBody["error"]): Response => Response.json({ error }, { status });

function validationResponse(error: ZodError): Response {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    (fields[issue.path.join(".") || "_"] ??= []).push(issue.message);
  }
  return errorResponse(400, { code: "VALIDATION", message: error.issues[0]?.message ?? "Geçersiz veri.", fields });
}

const PRISMA_ERRORS: Readonly<Record<string, [status: number, code: string, message: string]>> = {
  P2002: [409, "CONFLICT", "Bu kayıt zaten mevcut."],
  P2025: [404, "NOT_FOUND", "Kayıt bulunamadı."],
};

/** Her hatayı standart JSON yanıta çevirir; beklenmeyen hataların ayrıntısı yalnız sunucu günlüğüne yazılır. */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) return validationResponse(error);
  if (error instanceof AppError) return errorResponse(error.status, { code: error.code, message: error.message });
  if (error instanceof DomainError) {
    return errorResponse(DOMAIN_ERROR_STATUS[error.code], { code: error.code, message: error.message, details: error.details });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && PRISMA_ERRORS[error.code]) {
    const [status, code, message] = PRISMA_ERRORS[error.code];
    return errorResponse(status, { code, message });
  }
  console.error("[api] Beklenmeyen hata", error);
  return errorResponse(500, { code: "INTERNAL", message: "Beklenmeyen bir hata oluştu." });
}

export function apiHandler<Ctx = unknown>(
  handler: (request: Request, ctx: Ctx) => Promise<Response>,
): (request: Request, ctx: Ctx) => Promise<Response> {
  return async (request, ctx) => {
    try {
      return await handler(request, ctx);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const text = await request.text();
  let raw: unknown;
  try {
    raw = text.trim() ? JSON.parse(text) : {};
  } catch {
    throw badRequest("Geçersiz JSON gövdesi.");
  }
  return schema.parse(raw);
}

export function parseQuery<T>(request: Request, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(new URL(request.url).searchParams));
}
