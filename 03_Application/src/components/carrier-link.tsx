import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Link to the public carrier profile. `relative z-10` keeps it clickable
 * inside cards that use a stretched (full-card) link.
 */
export function CarrierLink({
  carrier,
  className,
}: {
  carrier: { id: string; name: string };
  className?: string;
}) {
  return (
    <Link
      href={`/carriers/${carrier.id}`}
      className={cn("relative z-10 font-medium underline-offset-4 hover:underline", className)}
    >
      {carrier.name}
    </Link>
  );
}
