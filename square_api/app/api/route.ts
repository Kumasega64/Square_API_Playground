import { getSquareApiBase, getSquareHeaders } from "@/lib/square/config";
import { NextResponse } from "next/server";

interface SquareCatalogObject {
  id: string;
  type: string;
  item_data?: {
    name: string;
    image_ids?: string[];
  };
}

interface SquareSearchResponse {
  objects?: SquareCatalogObject[];
  related_objects?: SquareCatalogObject[];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";

  if (!q) {
    return NextResponse.json({ products: [] });
  }

  try {
    const res = await fetch(
      `${getSquareApiBase()}/catalog/search-catalog-objects`,
      {
        method: "POST",
        headers: getSquareHeaders(),
        body: JSON.stringify({
          object_types: ["ITEM"],
          query: {
            text_query: {
              keywords: [q],
            },
          },
          limit: 5,
        }),
      }
    );

    const data: SquareSearchResponse = await res.json();

    const products =
      data.objects?.map((obj) => {
        return {
          id: obj.id,
          title: obj.item_data?.name || "Untitled",
          imageId: obj.item_data?.image_ids?.[0] || null,
        };
      }) || [];

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Square fetch error:", error);
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}