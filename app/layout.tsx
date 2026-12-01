import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AniCrew · Harvest board",
  description:
    "Schedule rice harvests, book local crews, and record attendance.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
