import "../globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Admin — Killa Rary", template: "%s · Admin" },
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { themeColor: "#171512", width: "device-width", initialScale: 1 };

/** Separate root layout: no 3D stage, no public chrome, English UI. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en">
      <body className="min-h-[100svh] bg-paper text-soot antialiased">{children}</body>
    </html>
  );
}
