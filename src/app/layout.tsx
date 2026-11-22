import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "OT Copilot · Intraoperative Surgical Console",
    template: "%s · OT Copilot",
  },
  description:
    "Real-time intraoperative workflow monitoring, milestone verification, and structured operative documentation for surgical teams.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
