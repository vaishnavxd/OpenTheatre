import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "OT Copilot · Theatre console",
    template: "%s · OT Copilot",
  },
  description:
    "An operating theatre assistant that knows the patient and the plan, follows the procedure, answers the team’s questions and drafts the operative note.",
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
