import {
  getSquareAccessToken,
  getSquareApiBase,
  getSquareHeaders,
  hasSquareAccessToken,
} from "./config";

export type CatalogCategory = {
  id: string;
  name: string;
  parentCategoryId: string | null;
};

export type CategoryTreeNode = CatalogCategory & {
  children: CategoryTreeNode[];
};

export type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  priceLabel: string | null;
};

export type SquareFetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

interface SquareMoney {
  amount?: number;
  currency?: string;
}

interface SquareCatalogObject {
  id: string;
  type: string;
  category_data?: {
    name?: string;
    parent_category?: { id?: string };
    is_top_level?: boolean;
  };
  image_data?: {
    url?: string;
  };
  item_data?: {
    name?: string;
    description?: string;
    description_plaintext?: string;
    image_ids?: string[];
    variations?: SquareCatalogObject[];
  };
  item_variation_data?: {
    name?: string;
    image_ids?: string[];
    pricing_type?: string;
    price_money?: SquareMoney;
  };
}

interface ListCatalogResponse {
  objects?: SquareCatalogObject[];
  cursor?: string;
  errors?: { detail?: string }[];
}

interface SearchCatalogItemsResponse {
  items?: SquareCatalogObject[];
  cursor?: string;
  errors?: { detail?: string }[];
}

function formatSquareErrors(errors?: { detail?: string }[]): string {
  if (!errors?.length) return "Square API request failed";
  return errors.map((e) => e.detail ?? "Unknown error").join("; ");
}

async function squareFetch<T>(
  path: string,
  init?: RequestInit
): Promise<SquareFetchResult<T>> {
  if (!getSquareAccessToken()) {
    return { ok: false, error: "SQUARE_ACCESS_TOKEN is not configured" };
  }

  try {
    const res = await fetch(`${getSquareApiBase()}${path}`, {
      ...init,
      headers: getSquareHeaders(init?.headers),
      cache: "no-store",
    });

    const data = (await res.json()) as T & {
      errors?: { detail?: string }[];
    };

    if (!res.ok) {
      return {
        ok: false,
        error: formatSquareErrors(data.errors) || `HTTP ${res.status}`,
      };
    }

    if (data.errors?.length) {
      return { ok: false, error: formatSquareErrors(data.errors) };
    }

    return { ok: true, data };
  } catch (err) {
    console.error("Square fetch error:", err);
    return { ok: false, error: "Failed to reach Square API" };
  }
}

function mapCategory(obj: SquareCatalogObject): CatalogCategory {
  return {
    id: obj.id,
    name: obj.category_data?.name ?? "Untitled category",
    parentCategoryId: obj.category_data?.parent_category?.id ?? null,
  };
}

export function buildCategoryTree(
  categories: CatalogCategory[]
): CategoryTreeNode[] {
  const nodes = new Map<string, CategoryTreeNode>(
    categories.map((category) => [
      category.id,
      { ...category, children: [] },
    ])
  );
  const roots: CategoryTreeNode[] = [];

  for (const category of categories) {
    const node = nodes.get(category.id)!;
    const parentId = category.parentCategoryId;

    if (parentId && nodes.has(parentId)) {
      nodes.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortTree = (tree: CategoryTreeNode[]) => {
    tree.sort((a, b) => a.name.localeCompare(b.name));
    for (const node of tree) {
      sortTree(node.children);
    }
  };

  sortTree(roots);
  return roots;
}

export function findCategoryById(
  categories: CatalogCategory[],
  categoryId: string
): CatalogCategory | undefined {
  return categories.find((category) => category.id === categoryId);
}

export function getChildCategories(
  categories: CatalogCategory[],
  parentCategoryId: string | null
): CatalogCategory[] {
  return categories
    .filter((category) => category.parentCategoryId === parentCategoryId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

function formatMoney(money: SquareMoney): string | null {
  if (money.amount == null || !money.currency) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: money.currency,
  }).format(money.amount / 100);
}

function getPriceLabel(
  itemData: NonNullable<SquareCatalogObject["item_data"]>
): string | null {
  const prices =
    itemData.variations
      ?.map((variation) => variation.item_variation_data?.price_money)
      .filter(
        (money): money is SquareMoney =>
          money?.amount != null && Boolean(money.currency)
      ) ?? [];

  if (prices.length === 0) return null;

  const formatted = [
    ...new Set(
      prices
        .map((money) => formatMoney(money))
        .filter((label): label is string => Boolean(label))
    ),
  ];

  if (formatted.length === 1) return formatted[0];

  const lowest = prices.reduce((min, money) =>
    (money.amount ?? 0) < (min.amount ?? 0) ? money : min
  );
  const lowestLabel = formatMoney(lowest);
  return lowestLabel ? `From ${lowestLabel}` : null;
}

function getItemImageId(
  itemData: NonNullable<SquareCatalogObject["item_data"]>
): string | null {
  if (itemData.image_ids?.[0]) return itemData.image_ids[0];

  for (const variation of itemData.variations ?? []) {
    const imageId = variation.item_variation_data?.image_ids?.[0];
    if (imageId) return imageId;
  }

  return null;
}

async function loadImageUrlById(): Promise<Map<string, string>> {
  const result = await listAllCatalogObjects("IMAGE");
  if (!result.ok) return new Map();

  const map = new Map<string, string>();
  for (const object of result.data) {
    const url = object.image_data?.url;
    if (url) map.set(object.id, url);
  }
  return map;
}

function mapItem(
  obj: SquareCatalogObject,
  imageUrlById: Map<string, string>
): CatalogItem {
  const itemData = obj.item_data;
  const imageId = itemData ? getItemImageId(itemData) : null;

  return {
    id: obj.id,
    name: itemData?.name ?? "Untitled",
    description:
      itemData?.description_plaintext?.trim() ||
      itemData?.description?.trim() ||
      null,
    imageUrl: imageId ? (imageUrlById.get(imageId) ?? null) : null,
    priceLabel: itemData ? getPriceLabel(itemData) : null,
  };
}

export async function listCategories(): Promise<
  SquareFetchResult<CatalogCategory[]>
> {
  const result = await listAllCatalogObjects("CATEGORY");
  if (!result.ok) return result;
  return {
    ok: true,
    data: result.data
      .map(mapCategory)
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function listAllItems(): Promise<SquareFetchResult<CatalogItem[]>> {
  const [result, imageUrlById] = await Promise.all([
    listAllCatalogObjects("ITEM"),
    loadImageUrlById(),
  ]);
  if (!result.ok) return result;
  return {
    ok: true,
    data: result.data
      .map((item) => mapItem(item, imageUrlById))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

async function listAllCatalogObjects(
  type: "CATEGORY" | "ITEM" | "IMAGE"
): Promise<SquareFetchResult<SquareCatalogObject[]>> {
  const objects: SquareCatalogObject[] = [];
  let cursor: string | undefined;

  do {
    const params = new URLSearchParams({ types: type });
    if (cursor) params.set("cursor", cursor);

    const page = await squareFetch<ListCatalogResponse>(
      `/catalog/list?${params.toString()}`
    );
    if (!page.ok) return page;

    if (page.data.objects?.length) {
      objects.push(...page.data.objects);
    }
    cursor = page.data.cursor;
  } while (cursor);

  return { ok: true, data: objects };
}

export async function searchCatalogItemsByCategory(
  categoryId: string
): Promise<SquareFetchResult<CatalogItem[]>> {
  const items: SquareCatalogObject[] = [];
  let cursor: string | undefined;

  const imageUrlByIdPromise = loadImageUrlById();

  do {
    const body: Record<string, unknown> = {
      category_ids: [categoryId],
    };
    if (cursor) body.cursor = cursor;

    const page = await squareFetch<SearchCatalogItemsResponse>(
      "/catalog/search-catalog-items",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    );
    if (!page.ok) return page;

    if (page.data.items?.length) {
      items.push(...page.data.items);
    }
    cursor = page.data.cursor;
  } while (cursor);

  const imageUrlById = await imageUrlByIdPromise;

  return {
    ok: true,
    data: items
      .map((item) => mapItem(item, imageUrlById))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export { hasSquareAccessToken } from "./config";
