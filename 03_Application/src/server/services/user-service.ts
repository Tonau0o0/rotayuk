import { Prisma } from "@/generated/prisma/client";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";
import { loginSchema, type RegisterInput } from "@/lib/validation/schemas";
import { conflict } from "../errors";

export async function registerUser(input: RegisterInput) {
  const { password, ...data } = input;
  const passwordHash = await hashPassword(password);
  try {
    return await prisma.user.create({ data: { ...data, passwordHash }, select: { id: true, role: true } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Bu e-posta adresiyle kayıtlı bir hesap zaten var.");
    }
    throw error;
  }
}

/** Geçerli kimlik bilgisi ve aktif hesap için kullanıcıyı, aksi halde null döndürür. */
export async function authenticate(raw: unknown) {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return null;
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user?.isActive || !(await verifyPassword(parsed.data.password, user.passwordHash))) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
