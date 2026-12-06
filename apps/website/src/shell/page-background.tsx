import { cn } from "tailwind-variants";

import { FolgenBackground } from "../features/folgen/components/folgen-artwork";

interface PageBackgroundProps {
  animate?: boolean;
  className?: string;
  imageUrl: string;
}

export function PageBackground({
  animate = false,
  className,
  imageUrl,
}: PageBackgroundProps) {
  return (
    <div
      className={cn(
        "fixed inset-0 -z-10 blur-[80px] brightness-50 duration-1000",
        {
          "sm:animate-breathe sm:motion-reduce:animate-none": animate,
        },
        className,
      )}
    >
      <FolgenBackground
        className="h-full w-full object-cover object-center"
        imageUrl={imageUrl}
        loading="eager"
      />
    </div>
  );
}
