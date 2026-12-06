import type { ComponentProps } from "react";

import { cn } from "tailwind-variants";

export interface BadgeProps extends ComponentProps<"span"> {
  label: string;
}

export function Badge({ className, label, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-block rounded-md px-2 py-1 text-xs font-semibold",
        className,
      )}
      {...rest}
    >
      {label}
    </span>
  );
}
