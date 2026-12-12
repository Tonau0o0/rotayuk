"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";

type ButtonProps = React.ComponentProps<typeof Button>;

/**
 * Calls a JSON API endpoint, shows a toast and refreshes server components.
 * Optional native confirm() for destructive actions.
 */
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
  method?: "POST" | "PATCH" | "DELETE";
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
