import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Hub | Enterprise knowledge & tools",
  description: "Approved processes, guidance, templates and operational tools for procurement, security clearance and project quality.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
