import React from "react";
import Link from "next/link";
import JsonLd from "./JsonLd";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const allItems = [{ label: "Home", href: "/" }, ...items];

  const breadcrumbListSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: allItems.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.href ? `https://gradpath.ai${item.href}` : undefined,
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbListSchema} />
      <nav aria-label="Breadcrumb" className="py-3 sm:py-4 text-xs font-medium text-[var(--color-muted)] overflow-hidden">
        <ol className="flex items-center space-x-1.5 sm:space-x-2 whitespace-nowrap overflow-x-auto">
          {allItems.map((item, idx) => {
            const isLast = idx === allItems.length - 1;
            return (
              <li key={idx} className="flex items-center space-x-1.5 sm:space-x-2 shrink-0 min-w-0">
                {idx > 0 && <span className="text-[var(--color-muted-soft)] select-none">/</span>}
                {isLast || !item.href ? (
                  <span className="font-semibold text-[var(--color-ink)] truncate max-w-[160px] sm:max-w-none">{item.label}</span>
                ) : (
                  <Link
                    href={item.href}
                    className="text-[var(--color-body)] hover:text-[var(--color-primary)] transition-colors truncate max-w-[90px] sm:max-w-none inline-block py-1"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
