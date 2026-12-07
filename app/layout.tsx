import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { GoogleTagManager } from "@next/third-parties/google";

import "./globals.css";
import PortfolioShell from "@/components/PortfolioShell";

const satoshi = localFont({
  src: [
    {
      path: "../public/fonts/Satoshi-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/Satoshi-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/Satoshi-Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../public/fonts/Satoshi-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

const siteUrl = "https://www.jonasnygaard.com";

const title = "Jonas Nygaard — Designer & Developer";

const description =
  "Jonas Nygaard is a designer and developer based in Oslo, Norway, crafting interactive digital experiences through creative development, motion, and thoughtful design.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: title,
    template: "%s | Jonas Nygaard",
  },

  description,

  applicationName: "Jonas Nygaard Portfolio",

  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: "Jonas Nygaard",
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary",
    title,
    description,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={satoshi.variable}>
      <body className={satoshi.className}>
        <PortfolioShell>{children}</PortfolioShell>

        <GoogleTagManager gtmId="GTM-NX4HM8MZ" />
      </body>
    </html>
  );
}
