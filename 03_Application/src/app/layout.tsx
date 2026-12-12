import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

/* istanbul ignore next -- next/font çağrısı enstrümante edilemez */
const geistSans = Geist({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
/* istanbul ignore next -- next/font çağrısı enstrümante edilemez */
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "RotaYük – Akıllı Lojistik Platformu", template: "%s · RotaYük" },
  description:
    "Yük sahipleri ile taşıyıcıları buluşturan; mola duraklı rota, radar uyarısı ve canlı takip sunan lojistik platformu.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      {/* Tarayıcı eklentileri (ör. Video Speed Controller "vsc-initialized") body'ye sınıf ekliyor; bu uyarıyı bastırır. */}
      <body className="flex min-h-full flex-col bg-muted/30" suppressHydrationWarning>
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
        <footer className="border-t bg-background py-6 text-center text-xs text-muted-foreground">
          RotaYük · Yazılım Doğrulama ve Geçerleme projesi · Tüm veriler sentetiktir
        </footer>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
