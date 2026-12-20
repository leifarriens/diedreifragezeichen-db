import { LoadingIndicator } from "./loading-indicator";

export function PageLoadingIndicator({
  ariaLabel = "Seite wird geladen…",
}: {
  ariaLabel?: string;
}) {
  return (
    <div className="fixed inset-0 grid flex-1 place-items-center">
      <LoadingIndicator ariaLabel={ariaLabel} type="???" />
    </div>
  );
}
