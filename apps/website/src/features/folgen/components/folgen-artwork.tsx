import {
  OptimizedImage,
  type OptimizedImageProps,
} from "../../../components/ui/optimized-image";

interface FolgenBackgroundProps extends Omit<
  OptimizedImageProps,
  "alt" | "size" | "src"
> {
  imageUrl: string;
}

export function FolgenBackground({
  imageUrl,
  loading = "lazy",
  ...rest
}: FolgenBackgroundProps) {
  return (
    <OptimizedImage
      alt="" // Decorative image, no alt text needed
      loading={loading}
      size={64}
      src={imageUrl}
      {...rest}
    />
  );
}
