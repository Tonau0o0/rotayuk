"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";

type ButtonProps = React.ComponentProps<typeof Button>;

/** JSON API uç noktasını çağırır, sonucu bildirir ve sayfayı yeniler; `confirmText` verilirse önce onay ister. */
export function ApiActionButton({
  url,
  method = "POST",
  body,
  confirmText,
  successText,
  children,
  ...buttonProps
}: Omit<ButtonProps, "onClick"> & {
  url: string;
  method?: "POST" | "PATCH";
  body?: unknown;
  confirmText?: string;
  successText: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onClick() {
    if (confirmText && !window.confirm(confirmText)) return;
    startTransition(async () => {
      try {
        await apiFetch(url, { method, body });
        toast.success(successText);
        router.refresh();
      } catch (e) {
        toast.error(errorMessage(e));
      }
    });
  }

  return (
    <Button {...buttonProps} onClick={onClick} disabled={pending || buttonProps.disabled}>
      {children}
    </Button>
  );
}
