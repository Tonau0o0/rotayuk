import { Badge } from "@/components/ui/badge";
import type { BookingStatus, ListingStatus } from "@/lib/domain/types";
import { BOOKING_STATUS_LABELS, LISTING_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const BOOKING_COLORS: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  APPROVED: "bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-100",
  LOADED: "bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-100",
  IN_TRANSIT: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100",
  DELIVERED: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  REJECTED: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-100",
  CANCELLED: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

const LISTING_COLORS: Record<ListingStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  FULL: "bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-100",
  CANCELLED: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  COMPLETED: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100",
  INACTIVE: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

export function BookingStatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return <Badge className={cn("border-0", BOOKING_COLORS[status], className)}>{BOOKING_STATUS_LABELS[status]}</Badge>;
}

export function ListingStatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  return <Badge className={cn("border-0", LISTING_COLORS[status], className)}>{LISTING_STATUS_LABELS[status]}</Badge>;
}
