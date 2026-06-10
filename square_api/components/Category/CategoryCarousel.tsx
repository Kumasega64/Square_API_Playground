"use client";

import Link from "next/link";
import { useRef } from "react";
import type { CatalogCategory } from "@/lib/square/catalog";

type CategoryCarouselProps = {
  categories: CatalogCategory[];
  selectedCategoryId?: string;
  /** Base path for carousel links (e.g. `/carousel?parent=XYZ`) */
  hrefBase: string;
  emptyMessage?: string;
};

export default function CategoryCarousel({
  categories,
  selectedCategoryId,
  hrefBase,
  emptyMessage = "No categories to show.",
}: CategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;
    const amount = Math.max(container.clientWidth * 0.75, 240);
    container.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (categories.length === 0) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{emptyMessage}</p>
    );
  }

  const separator = hrefBase.includes("?") ? "&" : "?";

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Scroll categories left"
        onClick={() => scroll("left")}
        className="absolute -left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50 sm:flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Scroll categories right"
        onClick={() => scroll("right")}
        className="absolute -right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50 sm:flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        ›
      </button>

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => {
          const isActive = selectedCategoryId === category.id;
          const href = `${hrefBase}${separator}pick=${encodeURIComponent(category.id)}`;

          return (
            <Link
              key={category.id}
              href={href}
              className={`min-w-[140px] shrink-0 snap-start rounded-xl border px-4 py-3 text-center transition-colors ${
                isActive
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                  : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
              }`}
            >
              <span className="block text-sm font-medium">{category.name}</span>
              <span className="mt-1 block font-mono text-[10px] opacity-70">
                {category.id.slice(0, 8)}…
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
