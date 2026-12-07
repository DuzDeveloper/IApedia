import { cn } from "@/lib/utils";

export function DividerMuesca({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 14"
      preserveAspectRatio="none"
      className={cn("block h-3.5 w-full text-line", className)}
      aria-hidden="true"
    >
      <path
        d="M0 1 H60 L68 13 H100"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
