export function ExternalLink({
  ariaLabel: ariaLabel,
  children,
  className,
  href,
  title,
}: {
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
  href: string;
  title?: string;
}) {
  return (
    <a
      aria-label={ariaLabel}
      className={className}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      title={title}
    >
      {children}
      <span className="sr-only">(externer Link)</span>
    </a>
  );
}
