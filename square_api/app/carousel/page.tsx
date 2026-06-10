import Link from "next/link";
import CategoryCarousel from "@/components/Category/CategoryCarousel";
import { verifySquareConnection } from "@/lib/square/auth";
import {
  findCategoryById,
  getChildCategories,
  hasSquareAccessToken,
  listCategories,
  searchCatalogItemsByCategory,
} from "@/lib/square/catalog";
import { isSquareSandbox } from "@/lib/square/config";

type PageProps = {
  searchParams: Promise<{ parent?: string; pick?: string }>;
};

export default async function CarouselPage({ searchParams }: PageProps) {
  const { parent: parentCategoryId, pick: pickedCategoryId } =
    await searchParams;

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

  const categoriesResult = await listCategories();
  const categories = categoriesResult.ok ? categoriesResult.data : [];

  const topLevelCategories = getChildCategories(categories, null);
  const parentCategory = parentCategoryId
    ? findCategoryById(categories, parentCategoryId)
    : undefined;
  const carouselCategories = parentCategoryId
    ? getChildCategories(categories, parentCategoryId)
    : topLevelCategories;

  const activeCategoryId =
    pickedCategoryId ??
    (carouselCategories.length === 1 ? carouselCategories[0]?.id : undefined);

  const activeCategory = activeCategoryId
    ? findCategoryById(categories, activeCategoryId)
    : undefined;

  const itemsResult = activeCategoryId
    ? await searchCatalogItemsByCategory(activeCategoryId)
    : null;

  const carouselHrefBase = parentCategoryId
    ? `/carousel?parent=${encodeURIComponent(parentCategoryId)}`
    : "/carousel";

  return (
    <div className="min-h-full flex-1 bg-white font-sans dark:bg-black">
      <main className="mx-auto flex max-w-5xl flex-col px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Carousel test ·{" "}
              {isSquareSandbox() ? "Sandbox" : "Production"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Category carousel
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Uses <code className="font-mono text-xs">/carousel?pick=…</code> —
              separate from the home page sidebar (
              <code className="font-mono text-xs">/?category=…</code>).
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            ← Back to catalog
          </Link>
        </div>

        {!categoriesResult.ok && (
          <p className="mb-4 text-sm text-red-600 dark:text-red-400">
            Could not load categories: {categoriesResult.error}
          </p>
        )}

        <section className="mb-8 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-sm font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            {parentCategory ? "Subcategories" : "Top-level categories"}
          </h2>
          {parentCategory && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              <span>Under</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {parentCategory.name}
              </span>
              <Link
                href="/carousel"
                className="text-zinc-500 underline hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Clear parent
              </Link>
            </div>
          )}
          <div className="mt-4">
            <CategoryCarousel
              categories={carouselCategories}
              selectedCategoryId={activeCategoryId}
              hrefBase={carouselHrefBase}
              emptyMessage={
                parentCategory
                  ? "This category has no subcategories. Pick it below to view its items."
                  : "No top-level categories found."
              }
            />
          </div>
        </section>

        {parentCategory &&
          carouselCategories.length === 0 &&
          !pickedCategoryId && (
            <section className="mb-8">
              <Link
                href={`${carouselHrefBase}&pick=${encodeURIComponent(parentCategory.id)}`}
                className="inline-flex rounded-lg border border-zinc-900 bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
              >
                View items in {parentCategory.name}
              </Link>
            </section>
          )}

        {!parentCategoryId && activeCategoryId && (
          <section className="mb-8">
            <Link
              href={`/carousel?parent=${encodeURIComponent(activeCategoryId)}${pickedCategoryId ? `&pick=${encodeURIComponent(pickedCategoryId)}` : ""}`}
              className="inline-flex rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              Drill into {activeCategory?.name ?? "category"} subcategories →
            </Link>
          </section>
        )}

        <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-sm font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Carousel preview items
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {activeCategory
              ? `Showing items for ${activeCategory.name}`
              : "Select a category in the carousel to preview items."}
          </p>

          <div className="mt-4">
            {!activeCategoryId ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No category selected yet.
              </p>
            ) : !itemsResult?.ok ? (
              <p className="text-sm text-red-600 dark:text-red-400">
                Could not load items: {itemsResult?.error}
              </p>
            ) : itemsResult.data.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No items in this category.
              </p>
            ) : (
              <>
                <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
                  {itemsResult.data.length}{" "}
                  {itemsResult.data.length === 1 ? "item" : "items"}
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {itemsResult.data.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
                    >
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">
                        {item.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {item.id}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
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
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      </div>
    </div>
  );
}
