import { Prisma } from "@/generated/prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";
import type { RegisterInput } from "@/lib/validation/schemas";
import { conflict } from "../errors";

export async function registerUser(input: RegisterInput): Promise<{ id: string; role: RegisterInput["role"] }> {
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        role: input.role,
        passwordHash,
      },
      select: { id: true, role: true },
    });
    return { id: user.id, role: user.role as RegisterInput["role"] };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Bu e-posta adresiyle kayıtlı bir hesap zaten var.");
    }
    throw error;
  }
}
