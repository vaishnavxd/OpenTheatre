"use client";

import { Toaster } from "sonner";
import { ToastProvider } from "@/components/ui";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
        {children}
        <Toaster
          position="bottom-right"
          theme="dark"
          toastOptions={{
            style: {
              background: "#1c1c1f",
              color: "#f5f5f7",
              border: "1px solid #26262a",
            },
          }}
        />
    </ToastProvider>
  );
}
