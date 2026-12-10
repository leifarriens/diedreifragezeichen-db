import {
  type ComponentProps,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { cn } from "tailwind-variants";

import styles from "./hover-card.module.css";

export interface HoverCardProps extends ComponentProps<"article"> {
  backgroundImage?: ReactNode;
}

export function HoverCard({
  backgroundImage,
  children,
  className,
  ...rest
}: HoverCardProps) {
  return (
    <article
      className={cn(
        styles.container,
        "group relative w-full overflow-hidden rounded-xl transition-transform duration-150 ease-out hover:z-10 hover:scale-[1.2] hover:shadow-2xl",
        className,
      )}
      {...rest}
    >
      {children}
      <HoverCardBackground>{backgroundImage ?? null}</HoverCardBackground>
    </article>
  );
}

function HoverCardBackground({ children }: PropsWithChildren) {
  return (
    <>
      <div
        className={cn(
          styles.overlay,
          "absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 ease-out group-focus-within:opacity-100 group-hover:opacity-100",
        )}
      >
        {children}
      </div>
      <div className="absolute inset-0 -z-20 bg-[#000e18] opacity-0 transition-opacity duration-150 ease-out group-focus-within:opacity-100 group-hover:opacity-100" />
    </>
  );
}
