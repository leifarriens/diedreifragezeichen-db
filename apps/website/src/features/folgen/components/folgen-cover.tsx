"use client";

import { useState } from "react";
import { cn } from "tailwind-variants";

import {
  OptimizedImage,
  type OptimizedImageProps,
} from "@/components/ui/optimized-image";

export interface FolgenCoverProps extends Omit<
  OptimizedImageProps,
  "alt" | "blurDataURL" | "placeholder" | "size" | "src"
> {
  alt?: string | undefined;
  coverPlaceholder?: null | string;
  coverUrl: null | string;
  folgenTitle: string;
  isInView?: boolean;
  showFallbackTitle?: boolean;
}

export function FolgenCover({
  alt,
  className,
  coverPlaceholder,
  coverUrl,
  folgenTitle,
  isInView = true,
  showFallbackTitle = true,
  style,
  ...rest
}: FolgenCoverProps) {
  const [isError, setIsError] = useState(false);

  if (!coverUrl || isError) {
    return (
      <div
        className={cn(
          "grid aspect-square w-full place-items-center rounded-xl bg-ddf-blue-950 p-4 transition-opacity duration-150 ease-in",
          className,
        )}
      >
        {showFallbackTitle && (
          <span className="text-center text-lg font-semibold">
            {folgenTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <OptimizedImage
      alt={alt ?? `Cover für ${folgenTitle}`}
      className={cn(
        "w-full rounded-xl object-cover transition-opacity duration-150 ease-in",
        className,
      )}
      onError={() => {
        setIsError(true);
      }}
      {...(coverPlaceholder && {
        blurDataURL: coverPlaceholder,
        placeholder: "blur" as const,
      })}
      size={640}
      src={coverUrl}
      style={{
        opacity: isInView ? 1 : 0,
        ...style,
      }}
      {...rest}
    />
  );
}
