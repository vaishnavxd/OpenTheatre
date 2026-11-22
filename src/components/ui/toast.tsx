"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { RxCheckCircled, RxCross2, RxExclamationTriangle, RxInfoCircled } from "react-icons/rx";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, string> = {
  success: "border-[#10B981]/40 text-[#F3F4F6]",
  error: "border-[#EF4444]/40 text-[#F3F4F6]",
  info: "border-[#2563EB]/40 text-[#F3F4F6]",
};

const toneIcons: Record<ToastTone, React.ReactNode> = {
  success: <RxCheckCircled className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />,
  error: <RxExclamationTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />,
  info: <RxInfoCircled className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const remove = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, tone = "success" }: { title: string; description?: string; tone?: ToastTone }) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => remove(id), 4500);
    },
    [remove],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-6 right-6 z-[60] flex w-[calc(100%-3rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-lg bg-[#151821] p-3.5 shadow-2xl border",
              toneStyles[item.tone],
            )}
          >
            {toneIcons[item.tone]}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-[#F3F4F6]">{item.title}</p>
              {item.description && <p className="mt-0.5 text-xs text-[#9CA3AF]">{item.description}</p>}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#9CA3AF] hover:bg-[#1D212E] hover:text-[#F3F4F6]"
              onClick={() => remove(item.id)}
            >
              <RxCross2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
