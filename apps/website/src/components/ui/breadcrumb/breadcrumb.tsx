import Link from "next/link";
import { Fragment } from "react";

interface BreadcrumbProps {
  items: { current?: boolean; href: string; label: string }[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm">
      <ol
        className="flex items-center gap-2 text-neutral-300"
        itemScope
        itemType="https://schema.org/BreadcrumbList"
      >
        {items.map((item, index) => {
          return (
            <Fragment key={item.label}>
              <li
                aria-current={item.current ? "page" : undefined}
                itemProp="itemListElement"
                itemScope
                itemType="https://schema.org/ListItem"
              >
                {item.current ? (
                  <span itemProp="name">{item.label}</span>
                ) : (
                  <Link
                    className="hover:text-neutral-100"
                    href={item.href}
                    itemProp="item"
                  >
                    <span itemProp="name">{item.label}</span>
                  </Link>
                )}
                <meta content={String(index + 1)} itemProp="position" />
              </li>
              {index < items.length - 1 && <li aria-hidden="true">›</li>}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
