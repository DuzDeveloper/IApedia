import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

function TitleBarControls() {
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      <span className="size-2 border border-current" />
      <span className="size-2 border border-current" />
      <span className="size-2 border border-current bg-current" />
    </div>
  );
}

export type WindowProps = HTMLAttributes<HTMLDivElement> & {
  title: string;
  tone?: "default" | "accent";
  actions?: ReactNode;
  bodyClassName?: string;
};

export function Window({
  title,
  tone = "default",
  actions,
  className,
  bodyClassName,
  children,
  ...props
}: WindowProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-retro border border-line bg-panel",
        className,
      )}
      {...props}
    >
      <header
        className={cn(
          "flex h-8 items-center justify-between gap-3 border-b border-line px-2.5",
          tone === "accent"
            ? "bg-accent text-accent-ink"
            : "bg-panel-alt text-ink",
        )}
      >
        <h2 className="truncate font-pixel text-[10px] uppercase tracking-wider">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <TitleBarControls />
        </div>
      </header>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}
