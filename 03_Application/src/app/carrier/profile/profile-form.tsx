"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { OwnCarrierProfileDto } from "@/server/services/carrier-profile-service";

const BIO_MAX = 500;

export function ProfileForm({ profile }: { profile: OwnCarrierProfileDto }) {
  const router = useRouter();
  const [bio, setBio] = useState(profile.bio ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await apiFetch("/api/carrier/profile", {
        method: "PATCH",
        body: {
          name: form.get("name"),
          companyName: form.get("companyName"),
          city: form.get("city"),
          bio,
        },
      });
      toast.success("Profil güncellendi.");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="companyName">Firma / görünen ad</Label>
          <Input
            id="companyName"
            name="companyName"
            defaultValue={profile.companyName ?? ""}
            maxLength={100}
            placeholder="Örn. Anadolu Lojistik"
          />
          <p className="text-xs text-muted-foreground">Boş bırakırsanız adınız gösterilir.</p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="name">Ad soyad</Label>
          <Input id="name" name="name" defaultValue={profile.name} required minLength={2} maxLength={100} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="city">Şehir</Label>
        <CitySelect id="city" name="city" defaultValue={profile.city ?? ""} placeholder="Seçilmedi" />
      </div>
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="bio">Kısa tanıtım</Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {bio.length} / {BIO_MAX}
          </span>
        </div>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={BIO_MAX}
          rows={5}
          placeholder="Hangi hatlarda çalışıyorsunuz, nelere dikkat ediyorsunuz?"
        />
      </div>
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Kaydediliyor..." : "Kaydet"}
      </Button>
    </form>
  );
}
