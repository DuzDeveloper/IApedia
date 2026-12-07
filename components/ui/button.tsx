import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "accent" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "icon";

const base =
  "inline-flex select-none items-center justify-center gap-2 rounded-retro border font-pixel uppercase tracking-wider transition-[transform,background-color,color,filter] duration-100 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  default:
    "retro-bevel border-line bg-panel text-ink hover:bg-panel-alt active:translate-y-px",
  accent:
    "retro-bevel border-line bg-accent text-accent-ink hover:brightness-110 active:translate-y-px active:brightness-95",
  danger:
    "retro-bevel border-line bg-danger text-danger-ink hover:brightness-110 active:translate-y-px active:brightness-95",
  ghost:
    "border-transparent bg-transparent text-ink hover:bg-panel-alt active:translate-y-px",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-7 px-2 text-[9px]",
  md: "h-9 px-3.5 text-[10px]",
  icon: "size-9 p-0",
};

export function buttonStyles({
  variant = "default",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "default",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
}
