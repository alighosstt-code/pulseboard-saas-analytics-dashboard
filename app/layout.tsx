import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulseboard — SaaS Analytics Dashboard | Portfolio Sample",
  description:
    "A multi-view SaaS analytics dashboard built with Next.js and TypeScript. Portfolio sample with fictional data.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
