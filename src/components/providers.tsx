"use client";

import { Toaster } from "sonner";
import { AppDataProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppDataProvider>
      <ToastProvider>
        {children}
        <Toaster
          position="bottom-right"
          theme="dark"
          toastOptions={{
            style: {
              background: "#22231F",
              color: "#F2F0E8",
              border: "1px solid #30312B",
            },
          }}
        />
      </ToastProvider>
    </AppDataProvider>
  );
}
