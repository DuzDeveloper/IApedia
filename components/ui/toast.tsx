"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, Check, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "default" | "success" | "danger";

type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
};

type ToastItem = ToastInput & { id: string };

type ToastContextValue = {
  toast: (input: ToastInput) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const variantStyles: Record<ToastVariant, string> = {
  default: "bg-accent text-accent-ink",
  success: "bg-success text-success-ink",
  danger: "bg-danger text-danger-ink",
};

const variantIcons: Record<ToastVariant, ReactNode> = {
  default: <Info className="size-4" />,
  success: <Check className="size-4" />,
  danger: <AlertTriangle className="size-4" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id =
      globalThis.crypto?.randomUUID?.() ??
      `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((current) => [...current.slice(-3), { ...input, id }]);
    window.setTimeout(() => dismiss(id), 5000);
  }, [dismiss]);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => {
          const variant = item.variant ?? "default";
          return (
            <div
              key={item.id}
              className="pointer-events-auto overflow-hidden rounded-retro border border-line bg-panel shadow-[3px_3px_0_0_var(--line)]"
            >
              <header
                className={cn(
                  "flex items-center justify-between gap-2 border-b border-line px-2.5 py-1.5",
                  variantStyles[variant],
                )}
              >
                <span className="flex items-center gap-2 font-pixel text-[10px] uppercase tracking-wider">
                  {variantIcons[variant]}
                  {item.title}
                </span>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Cerrar notificación"
                  className="inline-flex size-5 items-center justify-center rounded-retro-sm border border-transparent hover:border-current hover:bg-black/10"
                >
                  <X className="size-3" />
                </button>
              </header>
              {item.description ? (
                <p className="px-3 py-2 text-sm text-muted">
                  {item.description}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>");
  }
  return context;
}
