import {
  OptimizedImage,
  type OptimizedImageProps,
} from "@/components/ui/optimized-image";

interface FolgenBackgroundProps extends Omit<
  OptimizedImageProps,
  "alt" | "size" | "src"
> {
  imageUrl: string;
}

export function FolgenArtworkBackground({
  imageUrl,
  loading = "lazy",
  ...rest
}: FolgenBackgroundProps) {
  const isDataUrl = imageUrl.startsWith("data:");
  const alt = ""; // Decorative image, no alt text needed

  if (isDataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt={alt} loading={loading} src={imageUrl} {...rest} />
    );
  }

  return (
    <OptimizedImage
      alt={alt}
      loading={loading}
      size={64}
      src={imageUrl}
      {...rest}
    />
  );
}
