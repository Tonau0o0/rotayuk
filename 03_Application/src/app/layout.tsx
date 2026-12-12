import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "BoşKapasite — Yük araçlarındaki boş alanı paylaşın", template: "%s · BoşKapasite" },
  description:
    "Taşıyıcılar araçlarındaki boş alanı ilan eder, yük sahipleri bu alanı rezerve eder. Boş dönüşleri azaltın, daha ucuza taşıyın.",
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
          BoşKapasite · Boş kapasite paylaşım platformu (MVP)
        </footer>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
