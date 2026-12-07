"use client";

import {
  type ComponentProps,
  type PropsWithChildren,
  type ReactNode,
  useState,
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
  onFocusCapture,
  onPointerEnter,
  ...rest
}: HoverCardProps) {
  const [showBackground, setShowBackground] = useState(false);

  return (
    <article
      className={cn(
        styles.container,
        "group relative w-full overflow-hidden rounded-xl transition-transform duration-150 ease-out hover:z-10 hover:scale-[1.2] hover:shadow-2xl",
        className,
      )}
      onFocusCapture={(e) => {
        setShowBackground(true);
        onFocusCapture?.(e);
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setShowBackground(true);
        onPointerEnter?.(e);
      }}
      {...rest}
    >
      {children}
      <HoverCardBackground>
        {backgroundImage && showBackground ? backgroundImage : null}
      </HoverCardBackground>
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
