import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { listNotifications } from "@/server/services/notification-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Bildirimler" };

export default async function NotificationsPage() {
  const user = await requirePageUser(undefined, "/notifications");
  const items = await listNotifications(user.id);
  const hasUnread = items.some((n) => !n.isRead);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Bildirimler"
        actions={
          hasUnread ? (
            <ApiActionButton size="sm" variant="outline" url="/api/notifications/read" successText="Tümü okundu olarak işaretlendi.">
              Tümünü okundu yap
            </ApiActionButton>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <EmptyState title="Bildiriminiz yok." />
      ) : (
        <Card>
          <CardContent className="divide-y px-0">
            {items.map((n) => {
              const body = (
                <div className={cn("flex gap-3 px-4 py-3", !n.isRead && "bg-primary/5")}>
                  <span
                    className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.isRead ? "bg-transparent" : "bg-primary")}
                    aria-hidden
                  />
                  <div>
                    <p className={cn("text-sm", !n.isRead && "font-medium")}>{n.message}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                  </div>
                </div>
              );
              return n.link ? (
                <Link key={n.id} href={n.link} className="block hover:bg-muted/50">
                  {body}
                </Link>
              ) : (
                <div key={n.id}>{body}</div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
