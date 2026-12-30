import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Figtree, Newsreader } from "next/font/google";
import { appUrl } from "@/lib/env";
import "./globals.css";

const display = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "The SOVEREIGN Summit",
    template: "%s · The SOVEREIGN Summit",
  },
  description:
    "Two Days. One Summit. A District United. Rotaract District 3131, 13–14 February 2027.",
  applicationName: "The SOVEREIGN Summit",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "The SOVEREIGN Summit",
    description: "Two Days. One Summit. A District United. Rotaract District 3131 · 13–14 February 2027.",
    url: appUrl(),
    siteName: "The SOVEREIGN Summit",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The SOVEREIGN Summit",
    description: "Two Days. One Summit. A District United. 13–14 February 2027.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-[100dvh]">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
