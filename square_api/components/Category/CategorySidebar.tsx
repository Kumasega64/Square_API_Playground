"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CatalogCategory } from "@/lib/square/catalog";

type CategorySidebarProps = {
  categories: CatalogCategory[];
  activeCategoryId?: string;
};

type CategoryNode = CatalogCategory & {
  children: CategoryNode[];
};

export function CategorySidebar({
  categories,
  activeCategoryId,
}: CategorySidebarProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Build tree from flat Square categories
  const tree = useMemo(() => {
    const map = new Map<string, CategoryNode>();

    // Initialize nodes
    categories.forEach((cat) => {
      map.set(cat.id, { ...cat, children: [] });
    });

    const roots: CategoryNode[] = [];

    // Link children to parents
    categories.forEach((cat) => {
      const node = map.get(cat.id)!;

      const parentId = (cat as any).parentCategoryId ?? (cat as any).parent_category_id;

      if (parentId && map.has(parentId)) {
        map.get(parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }, [categories]);

  const linkClass = (isActive: boolean) =>
    `block w-full rounded-lg px-3 py-2 text-sm transition-colors ${
      isActive
        ? "bg-zinc-200 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
    }`;

  const renderNode = (node: CategoryNode, depth = 0) => {
    const isExpanded = !!expanded[node.id];
    const hasChildren = node.children.length > 0;
    const isActive = activeCategoryId === node.id;

    return (
      <li key={node.id}>
        <div
          className="flex items-center gap-1"
          style={{ paddingLeft: depth * 10 }}
        >
          {hasChildren ? (
            <button
              onClick={() => toggle(node.id)}
              className="w-6 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50"
            >
              {isExpanded ? "▼" : "▶"}
            </button>
          ) : (
            <span className="w-6" />
          )}

          <Link
            href={`/?category=${encodeURIComponent(node.id)}`}
            className={linkClass(isActive)}
          >
            {node.name}
          </Link>
        </div>

        {hasChildren && isExpanded && (
          <ul className="mt-1 flex flex-col gap-1">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Categories
        </h2>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="flex flex-col gap-1">
          <li>
            <Link href="/" className={linkClass(!activeCategoryId)}>
              All items
            </Link>
          </li>

          {tree.map((node) => renderNode(node))}
        </ul>
      </nav>
    </aside>
  );
}
