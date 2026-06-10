"use client";

import Image from "next/image";
import Link from "next/link";

export type SquareProductCardType = {
  id: string;
  name: string;
  handle?: string;
  imageUrl?: string | null;
  price?: string;
  metadata?: {
    author?: string;
    year?: string;
    condition?: string;
  };
};

export const ProductCard = ({
  product,
}: {
  product: SquareProductCardType;
}) => {
  const author = product.metadata?.author;
  const year = product.metadata?.year;
  const condition = product.metadata?.condition;

  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col gap-3 rounded-3xl border border-zinc-200 bg-white/80 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
    >
      {/* IMAGE */}
      {product.imageUrl ? (
        <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="aspect-[5/4] rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      )}

      {/* CONTENT */}
      <div className="flex flex-col gap-2">
        <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">
          {year ? `Circa ${year}` : "Vintage"} - {condition ?? "Fine"}
        </div>

        <h3 className="line-clamp-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {product.name}
        </h3>

        {author && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            by {author}
          </p>
        )}

        {product.price && (
          <div className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {product.price}
          </div>
        )}
      </div>
    </Link>
  );
};