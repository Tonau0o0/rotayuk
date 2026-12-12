import type { Role } from "@/lib/domain/types";

/** Authenticated actor passed into services (framework-agnostic). */
export interface Actor {
  id: string;
  role: Role;
}
