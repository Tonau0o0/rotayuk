import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/** Either the root client or an interactive-transaction client. */
export type Db = PrismaClient | Prisma.TransactionClient;
export type Tx = Prisma.TransactionClient;

/** Interactive transaction options used for every capacity-mutating operation. */
export const TX_OPTIONS = {
  maxWait: 10_000,
  timeout: 15_000,
} as const;
