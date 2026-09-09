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
      item: item.href ? `https://TODO(gradpath-domain).com${item.href}` : undefined,
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbListSchema} />
      <nav aria-label="Breadcrumb" className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400">
        <ol className="flex items-center space-x-2 flex-wrap">
          {allItems.map((item, idx) => {
            const isLast = idx === allItems.length - 1;
            return (
              <li key={idx} className="flex items-center space-x-2">
                {idx > 0 && <span className="text-slate-400 select-none">/</span>}
                {isLast || !item.href ? (
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                ) : (
                  <Link
                    href={item.href}
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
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
