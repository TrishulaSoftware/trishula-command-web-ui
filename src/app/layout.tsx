import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trishula Command Web UI — WBS & Telemetry Dashboard",
  description:
    "Interactive React + TypeScript + Tailwind WBS & telemetry dashboard exportable as a static bundle for GitHub Pages. Architect: Cliff Finneyfrock.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
