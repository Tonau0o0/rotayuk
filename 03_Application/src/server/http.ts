import { ZodError, type ZodType } from "zod";
import { DomainError } from "@/lib/domain/errors";
import { Prisma } from "@/generated/prisma/client";
import { AppError, badRequest, DOMAIN_ERROR_STATUS } from "./errors";

export interface ApiErrorBody {
  error: string;
  code: string;
  fieldErrors?: Record<string, string[]>;
}

export function json<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}

function errorResponse(status: number, body: ApiErrorBody): Response {
  return Response.json(body, { status });
}

/** Maps any thrown error to a consistent JSON error response. */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    const first = error.issues[0]?.message ?? "Geçersiz veri.";
    return errorResponse(400, { error: first, code: "VALIDATION", fieldErrors });
  }
  if (error instanceof AppError) {
    return errorResponse(error.status, { error: error.message, code: error.code });
  }
  if (error instanceof DomainError) {
    return errorResponse(DOMAIN_ERROR_STATUS[error.code], { error: error.message, code: error.code });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return errorResponse(409, { error: "Bu kayıt zaten mevcut.", code: "CONFLICT" });
    }
    if (error.code === "P2025") {
      return errorResponse(404, { error: "Kayıt bulunamadı.", code: "NOT_FOUND" });
    }
  }
  console.error("[api] Unhandled error", error);
  return errorResponse(500, { error: "Beklenmeyen bir hata oluştu.", code: "INTERNAL" });
}

/** Wraps a route handler so every error becomes a typed JSON response. */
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

/** Parses a JSON body and validates it with the given Zod schema. */
export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw badRequest("Geçersiz JSON gövdesi.");
  }
  return schema.parse(raw);
}

/** Like parseBody, but an empty body is treated as `{}`. */
export async function parseOptionalBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const text = await request.text();
  if (!text.trim()) return schema.parse({});
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw badRequest("Geçersiz JSON gövdesi.");
  }
  return schema.parse(raw);
}

/** Validates URL search params with the given Zod schema. */
export function parseQuery<T>(request: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  return schema.parse(params);
}

/** Multipart overhead allowance on top of the file size limit. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

/**
 * Reads the `file` field of a multipart/form-data upload. Oversized bodies are
 * refused from Content-Length before anything is buffered.
 * Type / content validation happens in processUploadedImage.
 */
export async function readUploadedFile(request: Request, maxBytes: number): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > maxBytes + MULTIPART_OVERHEAD_BYTES) {
    throw new AppError("BAD_REQUEST", "Dosya çok büyük (en fazla 5 MB).", 413);
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    throw badRequest("Dosya multipart/form-data olarak gönderilmelidir.");
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw badRequest("Yükleme okunamadı.");
  }
  return form.get("file");
}
