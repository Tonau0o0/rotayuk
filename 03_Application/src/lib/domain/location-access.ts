import type { ShipmentStatus } from "./types";

/** BR-06: canlı konum yalnız YOLDA iken ve ilgili Yük Sahibine açıktır (STP DT-3). */

export type LocationAccess = "ALLOW" | "UNAUTHENTICATED" | "FORBIDDEN";

export function locationAccess(
  status: ShipmentStatus,
  ownerShipperId: string,
  requester: { id: string } | null,
): LocationAccess {
  if (!requester) return "UNAUTHENTICATED";
  return status === "YOLDA" && requester.id === ownerShipperId ? "ALLOW" : "FORBIDDEN";
}
