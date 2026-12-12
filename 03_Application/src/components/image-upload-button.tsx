"use client";

import { UploadIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiUpload, errorMessage } from "@/lib/api-client";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/uploads";

/**
 * Picks one image and uploads it as multipart/form-data. Type and size are
 * pre-checked here for fast feedback; the server enforces (and re-encodes) anyway.
 */
export function ImageUploadButton({
  url,
  label,
  successText,
  disabled,
  size = "sm",
  variant = "outline",
}: {
  url: string;
  label: string;
  successText: string;
  disabled?: boolean;
  size?: "sm" | "default" | "xs";
  variant?: "outline" | "secondary" | "default";
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same file again
    if (!file) return;
    if (!(ALLOWED_IMAGE_TYPES as ReadonlyArray<string>).includes(file.type)) {
      toast.error("Sadece JPEG, PNG ya da WebP görseller yüklenebilir.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Görsel en fazla 5 MB olabilir.");
      return;
    }
    setPending(true);
    try {
      await apiUpload(url, file);
      toast.success(successText);
      router.refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={onChange}
      />
      <Button
        type="button"
        size={size}
        variant={variant}
        disabled={disabled || pending}
        onClick={() => inputRef.current?.click()}
      >
        <UploadIcon /> {pending ? "Yükleniyor..." : label}
      </Button>
    </>
  );
}
