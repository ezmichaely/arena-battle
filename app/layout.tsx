import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arena Battle",
  description:
    "A text-based C++ arena game from 2018, rebuilt for the web in two flavors: retro terminal and modern arena.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
