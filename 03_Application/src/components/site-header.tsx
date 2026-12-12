import { BellIcon, LogOutIcon, TruckIcon } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/domain/types";
import { ROLE_LABELS } from "@/lib/labels";
import { getCurrentUser } from "@/server/session";
import { countUnread } from "@/server/services/notification-service";

type NavLink = { href: string; label: string };
const LOADS: NavLink = { href: "/loads", label: "Yük İlanları" };
const TRUCKS: NavLink = { href: "/vehicle-listings", label: "Boş Araçlar" };
const OFFERS: NavLink = { href: "/offers", label: "Teklifler" };
const SHIPMENTS: NavLink = { href: "/shipments", label: "Sevkiyatlar" };

const NAV: Record<Role | "GUEST", NavLink[]> = {
  GUEST: [],
  SHIPPER: [{ href: "/shipper/loads", label: "İlanlarım" }, TRUCKS, LOADS, OFFERS, SHIPMENTS],
  CARRIER: [LOADS, { href: "/carrier/listings", label: "Araç İlanlarım" }, { href: "/carrier/vehicles", label: "Araçlarım" }, OFFERS, SHIPMENTS, { href: "/routes", label: "Akıllı Rota" }, TRUCKS],
  ADMIN: [{ href: "/admin", label: "Yönetim" }, SHIPMENTS, LOADS, TRUCKS],
};

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export async function SiteHeader() {
  const user = await getCurrentUser();
  const unread = user ? await countUnread(user.id) : 0;
  const links = NAV[user?.role ?? "GUEST"];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <TruckIcon className="size-5 text-primary" />
          <span>RotaYük</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Button key={l.href} asChild variant="ghost" size="sm">
              <Link href={l.href}>{l.label}</Link>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label="Bildirimler">
                <Link href="/notifications">
                  <BellIcon />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
              </Button>
              <div className="hidden text-right leading-tight sm:block">
                <div className="text-sm font-medium">{user.name}</div>
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
              <form action={signOutAction}>
                <Button type="submit" variant="outline" size="sm" aria-label="Çıkış yap">
                  <LogOutIcon />
                  <span className="hidden sm:inline">Çıkış</span>
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Giriş</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Kayıt ol</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile navigation */}
      <nav className="flex gap-1 overflow-x-auto border-t px-2 py-1.5 md:hidden">
        {links.map((l) => (
          <Button key={l.href} asChild variant="ghost" size="sm" className="shrink-0">
            <Link href={l.href}>{l.label}</Link>
          </Button>
        ))}
      </nav>
    </header>
  );
}
