import type { CatalogItem } from "@/lib/square/catalog";

type CatalogItemCardProps = {
  item: CatalogItem;
};

export function CatalogItemCard({ item }: CatalogItemCardProps) {
  return (
    <li className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-900">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-sm text-zinc-400">
            No image
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
            {item.name}
          </h3>
          {item.priceLabel && (
            <p className="shrink-0 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {item.priceLabel}
            </p>
          )}
        </div>

        {item.description ? (
          <p className="line-clamp-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {item.description}
          </p>
        ) : (
          <p className="text-sm italic text-zinc-400 dark:text-zinc-500">
            No description
          </p>
        )}
      </div>
    </li>
  );
}
