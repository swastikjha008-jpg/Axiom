import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import "./globals.css";

const instrument = localFont({
  src: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-editorial",
  display: "swap",
});
const geist = localFont({ src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", variable: "--font-interface", weight: "100 900", display: "swap" });
const geistMono = localFont({ src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", variable: "--font-technical", weight: "100 900", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Axiom — Research beyond answers", template: "%s · Axiom" },
  description: "A research workspace for planning an inquiry, tracing sources, and turning complex questions into clear reports. Explore the interactive demo.",
};

export const viewport: Viewport = { themeColor: "#fdfdfe" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${instrument.variable} ${geist.variable} ${geistMono.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
