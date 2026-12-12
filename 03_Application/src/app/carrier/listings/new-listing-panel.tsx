"use client";

import { PlusIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { VehicleDto } from "@/server/dto";
import { ListingForm } from "./listing-form";

export function NewListingPanel({ vehicles, defaultOpen }: { vehicles: VehicleDto[]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  if (vehicles.length === 0) {
    return (
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm">İlan açmak için önce bir araç eklemelisiniz.</span>
          <Button asChild>
            <Link href="/carrier/vehicles">Araç ekle</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!open) {
    return (
      <Button className="mb-6" size="lg" onClick={() => setOpen(true)}>
        <PlusIcon /> Yeni boş kapasite ilanı
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Yeni ilan</CardTitle>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Kapat">
          <XIcon />
        </Button>
      </CardHeader>
      <CardContent>
        <ListingForm vehicles={vehicles} onDone={() => setOpen(false)} />
      </CardContent>
    </Card>
  );
}
