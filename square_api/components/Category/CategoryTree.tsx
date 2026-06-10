"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  buildCategoryTree,
  type CatalogCategory,
  type CategoryTreeNode,
} from "@/lib/square/catalog";

type CategoryTreeProps = {
  categories: CatalogCategory[];
  activeCategoryId?: string;
};

function hasActiveDescendant(
  node: CategoryTreeNode,
  activeCategoryId?: string
): boolean {
  if (!activeCategoryId) return false;
  if (node.id === activeCategoryId) return true;
  return node.children.some((child) =>
    hasActiveDescendant(child, activeCategoryId)
  );
}

function CategoryTreeNodeItem({
  node,
  activeCategoryId,
}: {
  node: CategoryTreeNode;
  activeCategoryId?: string;
}) {
  const containsActive = hasActiveDescendant(node, activeCategoryId);
  const [open, setOpen] = useState(containsActive);
  const hasChildren = node.children.length > 0;
  const isActive = activeCategoryId === node.id;

  const linkClass = isActive
    ? "flex-1 rounded-lg px-2 py-2 text-sm font-semibold bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
    : "flex-1 rounded-lg px-2 py-2 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50";

  return (
    <li>
      <div className="flex items-stretch gap-0.5">
        {hasChildren ? (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
            onClick={() => setOpen((value) => !value)}
            className="flex w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
          >
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`}
            >
              <path
                d="M6 4l4 4-4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : (
          <span className="w-7 shrink-0" aria-hidden="true" />
        )}
        <Link
          href={`/?category=${encodeURIComponent(node.id)}`}
          className={linkClass}
        >
          {node.name}
        </Link>
      </div>
      {hasChildren && open && (
        <ul className="ml-3 mt-1 flex flex-col gap-1 border-l border-zinc-200 pl-2 dark:border-zinc-800">
          {node.children.map((child) => (
            <CategoryTreeNodeItem
              key={child.id}
              node={child}
              activeCategoryId={activeCategoryId}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CategoryTree({
  categories,
  activeCategoryId,
}: CategoryTreeProps) {
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  return (
    <ul className="flex flex-col gap-1">
      {tree.map((node) => (
        <CategoryTreeNodeItem
          key={node.id}
          node={node}
          activeCategoryId={activeCategoryId}
        />
      ))}
    </ul>
  );
}
