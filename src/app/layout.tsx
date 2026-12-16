import type { Metadata, Viewport } from "next";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import { ToastProvider } from "@/components/ui";
import { AuthEvents } from "@/components/auth/AuthEvents";

export const metadata: Metadata = { title: { default: "Laporan Perjadin", template: "%s · Laporan Perjadin" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#eef1ea" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body><ToastProvider><AuthEvents />{children}</ToastProvider></body>
    </html>
  );
}
