import Link from "next/link";
import { CatalogItemCard } from "@/components/Catalog/CatalogItemCard";
import { CategorySidebar } from "@/components/Category/CategorySidebar";
import { verifySquareConnection } from "@/lib/square/auth";
import {
  hasSquareAccessToken,
  listAllItems,
  listCategories,
  searchCatalogItemsByCategory,
} from "@/lib/square/catalog";
import { isSquareSandbox } from "@/lib/square/config";

type PageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function Home({ searchParams }: PageProps) {
  const { category: activeCategoryId } = await searchParams;

  if (!hasSquareAccessToken()) {
    return (
      <SetupMessage message="Add SQUARE_ACCESS_TOKEN and auot (or SQUARE_AUTO_ACCESS_TOKEN) to square_api/.env.local with SQUARE_ENV=sandbox, then restart the dev server." />
    );
  }

  const authResult = await verifySquareConnection();
  if (!authResult.ok) {
    return (
      <SetupMessage
        message={`Square authentication failed: ${authResult.error}. Set SQUARE_ENV=sandbox in .env.local and use your sandbox test-store token (auot / SQUARE_AUTO_ACCESS_TOKEN).`}
      />
    );
  }

  const [categoriesResult, itemsResult] = await Promise.all([
    listCategories(),
    activeCategoryId
      ? searchCatalogItemsByCategory(activeCategoryId)
      : listAllItems(),
  ]);

  const categories = categoriesResult.ok ? categoriesResult.data : [];

  const activeCategoryName = activeCategoryId
    ? categories.find((c) => c.id === activeCategoryId)?.name
    : undefined;

  return (
    <div className="flex min-h-full flex-1 bg-white font-sans dark:bg-black">
      <CategorySidebar
        categories={categories}
        activeCategoryId={activeCategoryId}
      />

      <main className="flex flex-1 flex-col overflow-hidden">
        <header className="border-b border-zinc-200 px-6 py-5 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isSquareSandbox() ? "Sandbox" : "Production"} ·{" "}
            {authResult.locations.map((l) => l.name).join(", ") || "Connected"}
          </p>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              {activeCategoryName ?? "All items"}
            </h1>
            <Link
              href="/carousel"
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-900"
            >
              Carousel test →
            </Link>
            <Link
              href="/checkout-test"
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-900"
            >
              Checkout test →
            </Link>
          </div>

          {!categoriesResult.ok && (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">
              Could not load categories: {categoriesResult.error}
            </p>
          )}
        </header>

        {/* ITEMS GRID */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!itemsResult.ok ? (
            <p className="text-sm text-red-600 dark:text-red-400">
              Could not load items: {itemsResult.error}
            </p>
          ) : itemsResult.data.length === 0 ? (
            <p className="text-zinc-600 dark:text-zinc-400">
              {activeCategoryId
                ? "No items in this category."
                : "No catalog items found."}
            </p>
          ) : (
            <>
              <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
                {itemsResult.data.length}{" "}
                {itemsResult.data.length === 1 ? "item" : "items"}
              </p>

              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {itemsResult.data.map((item) => (
                  <CatalogItemCard key={item.id} item={item} />
                ))}
              </ul>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function SetupMessage({ message }: { message: string }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-white px-6 dark:bg-black">
      <div className="max-w-md rounded-lg border border-zinc-200 p-6 dark:border-zinc-800">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Square catalog setup
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {message}
        </p>
      </div>
    </div>
  );
}