import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Chip({
  children,
  variant = "outline",
  color,
  className,
  style,
  title,
}: {
  children: ReactNode;
  variant?: "outline" | "solid" | "accent" | "danger";
  /** Color hex para el borde inferior completo del chip. */
  color?: string;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <span
      title={title}
      style={color ? { ...style, borderBottomColor: color } : style}
      className={cn(
        "inline-flex items-center gap-1 rounded-retro-sm border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-wide",
        color && "border-b-[3px]",
        variant === "outline" && "bg-transparent text-muted",
        variant === "solid" && "bg-panel-alt text-ink",
        variant === "accent" && "bg-accent text-accent-ink",
        variant === "danger" && "bg-danger text-danger-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}
