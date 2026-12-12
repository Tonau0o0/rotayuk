import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ImageUploadButton } from "@/components/image-upload-button";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOwnCarrierProfile } from "@/server/services/carrier-profile-service";
import { requirePageUser } from "@/server/session";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profilim" };

export default async function CarrierProfileEditPage() {
  const user = await requirePageUser(["CARRIER"], "/carrier/profile");
  const profile = await getOwnCarrierProfile(user);

  return (
    <div>
      <PageHeader
        title="Profilim"
        description="Bu bilgiler herkese açık taşıyıcı profilinizde görünür. Telefon ve e-postanız yalnızca onaylı rezervasyonu olan yük sahiplerine gösterilir."
        actions={
          <Button asChild variant="outline">
            <Link href={`/carriers/${profile.id}`}>
              <ExternalLinkIcon /> Profil önizlemesi
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>Profil bilgileri</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm profile={profile} />
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Logo</CardTitle>
            <CardDescription>JPEG, PNG ya da WebP · en fazla 5 MB. Kare görseller en iyi sonucu verir.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-3">
            <div className="relative size-28 overflow-hidden rounded-xl bg-muted">
              {profile.logoUrl ? (
                <Image src={profile.logoUrl} alt="Logo" fill unoptimized sizes="112px" className="object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-xs text-muted-foreground">
                  Logo yok
                </span>
              )}
            </div>
            <ImageUploadButton
              url="/api/carrier/profile/logo"
              label={profile.logoUrl ? "Logoyu değiştir" : "Logo yükle"}
              successText="Logo güncellendi."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
