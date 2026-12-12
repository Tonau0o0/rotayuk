import { CalendarIcon, MailIcon, MapPinIcon, PhoneIcon, StarIcon, TruckIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/page-header";
import { ListingCard, RouteLine } from "@/components/listing-card";
import { VehicleGallery } from "@/components/vehicle-photos";
import { VehicleStatusBadge } from "@/components/vehicle-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatDimensions, formatNumber, formatShortDateTime, formatVolume, formatWeight } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { getCarrierDisplayName, getCarrierProfile, type CarrierProfileDto } from "@/server/services/carrier-profile-service";
import { getCurrentUser } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/carriers/[id]">): Promise<Metadata> {
  const name = await getCarrierDisplayName((await params).id);
  return { title: name ?? "Taşıyıcı bulunamadı" };
}

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          className={cn("size-4", n <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")}
        />
      ))}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted px-3 py-2">
      <div className="text-lg font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function ProfileHeader({ profile }: { profile: CarrierProfileDto }) {
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr-TR"))
    .join("");
  return (
    <Card>
      <CardContent className="grid gap-5 md:grid-cols-[1fr_auto]">
        <div className="flex gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-primary/10 sm:size-20">
            {profile.logoUrl ? (
              <Image src={profile.logoUrl} alt={`${profile.displayName} logosu`} fill unoptimized sizes="80px" className="object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center text-xl font-semibold text-primary">
                {initials}
              </span>
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-xl font-semibold sm:text-2xl">{profile.displayName}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {profile.city && (
                <span className="flex items-center gap-1">
                  <MapPinIcon className="size-4" /> {profile.city}
                </span>
              )}
              <span className="flex items-center gap-1">
                <CalendarIcon className="size-4" /> {formatDate(profile.memberSince)} tarihinden beri üye
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {profile.ratingCount > 0 ? (
                <>
                  <Stars rating={profile.ratingAvg} />
                  <span className="font-medium">{formatNumber(profile.ratingAvg)}</span>
                  <span className="text-muted-foreground">({profile.ratingCount} değerlendirme)</span>
                </>
              ) : (
                <span className="text-muted-foreground">Henüz değerlendirme yok</span>
              )}
            </div>
            {profile.bio && <p className="max-w-prose pt-1 text-sm whitespace-pre-line">{profile.bio}</p>}
          </div>
        </div>

        <div className="grid h-fit grid-cols-2 gap-2 md:w-64">
          <Stat label="Tamamlanan sefer" value={String(profile.completedTripCount)} />
          {profile.averageOccupancy !== null && (
            <Stat label="Ortalama doluluk" value={`%${Math.round(profile.averageOccupancy * 100)}`} />
          )}
          <Stat label="Araç" value={String(profile.vehicles.length)} />
        </div>

        {profile.contact && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t pt-3 text-sm md:col-span-2">
            {profile.contact.phone && (
              <a href={`tel:${profile.contact.phone}`} className="flex items-center gap-1.5 text-primary">
                <PhoneIcon className="size-4" /> {profile.contact.phone}
              </a>
            )}
            <a href={`mailto:${profile.contact.email}`} className="flex items-center gap-1.5 text-primary">
              <MailIcon className="size-4" /> {profile.contact.email}
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default async function CarrierProfilePage({ params }: PageProps<"/carriers/[id]">) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const profile = await getCarrierProfile(id, viewer);
  if (!profile) notFound();

  return (
    <div className="space-y-8">
      <ProfileHeader profile={profile} />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <TruckIcon className="size-5" /> Araç filosu
        </h2>
        {profile.vehicles.length === 0 ? (
          <EmptyState title="Henüz araç eklenmemiş." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {profile.vehicles.map((v) => {
              const dims = formatDimensions(v.lengthCm, v.widthCm, v.heightCm);
              return (
                <Card key={v.id} className="pt-0">
                  <VehicleGallery photos={v.photos ?? []} alt={`${VEHICLE_TYPE_LABELS[v.type]} ${v.plate}`} />
                  <CardHeader className="gap-2">
                    <VehicleStatusBadge status={v.status} className="w-fit" />
                    <CardTitle className="flex items-baseline justify-between gap-2">
                      <span>{VEHICLE_TYPE_LABELS[v.type]}</span>
                      <span className="text-sm font-normal text-muted-foreground">{v.plate}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">Toplam hacim</div>
                      <div className="font-medium tabular-nums">{formatVolume(v.totalVolumeM3)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Maks. ağırlık</div>
                      <div className="font-medium tabular-nums">{formatWeight(v.maxWeightKg)}</div>
                    </div>
                    {dims && (
                      <div className="col-span-2">
                        <div className="text-xs text-muted-foreground">Kasa ölçüleri (U × G × Y)</div>
                        <div className="font-medium">{dims}</div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">İlanlar</h2>
        {profile.listings.length === 0 ? (
          <EmptyState title="Şu anda aktif ya da yaklaşan ilan yok." />
        ) : (
          <div className="space-y-3">
            {profile.listings.map((l) => (
              <ListingCard key={l.id} listing={l} showStatus showArrival />
            ))}
          </div>
        )}

        {profile.recentTrips.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Son tamamlanan seferler</h3>
            <ul className="divide-y rounded-xl border">
              {profile.recentTrips.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <RouteLine listing={{ ...t, stops: [] }} className="text-sm" />
                  <span className="text-muted-foreground">
                    {formatShortDateTime(t.departureAt)} · Doluluk %{t.occupancyPercent}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Yorumlar</h2>
        {profile.reviews.length === 0 ? (
          <EmptyState title="Henüz yorum yok." />
        ) : (
          <div className="space-y-3">
            {profile.reviews.map((r) => (
              <Card key={r.id} className="py-4">
                <CardContent className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Stars rating={r.rating} />
                      <span className="text-sm font-medium">{r.authorName}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {r.route} · {formatDate(r.createdAt)}
                    </span>
                  </div>
                  {r.comment && <p className="text-sm">{r.comment}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
