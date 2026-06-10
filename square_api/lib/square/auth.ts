import {
  getSquareApiBase,
  getSquareAccessToken,
  getSquareHeaders,
} from "./config";

export type SquareLocation = {
  id: string;
  name: string;
  status?: string;
};

type ListLocationsResponse = {
  locations?: {
    id?: string;
    name?: string;
    status?: string;
  }[];
  errors?: { detail?: string; code?: string }[];
};

/** Verifies the access token against Square (lists merchant locations). */
export async function verifySquareConnection(): Promise<
  | { ok: true; locations: SquareLocation[] }
  | { ok: false; error: string }
> {
  const token = getSquareAccessToken();
  if (!token) {
    return { ok: false, error: "SQUARE_ACCESS_TOKEN is not configured" };
  }

  try {
    const res = await fetch(`${getSquareApiBase()}/locations`, {
      headers: getSquareHeaders(),
      cache: "no-store",
    });

    const data = (await res.json()) as ListLocationsResponse;

    if (!res.ok || data.errors?.length) {
      const detail =
        data.errors?.map((e) => e.detail ?? e.code).join("; ") ||
        `HTTP ${res.status}`;
      return { ok: false, error: detail };
    }

    const locations =
      data.locations
        ?.filter((loc): loc is { id: string; name?: string; status?: string } =>
          Boolean(loc.id)
        )
        .map((loc) => ({
          id: loc.id,
          name: loc.name ?? "Unnamed location",
          status: loc.status,
        })) ?? [];

    return { ok: true, locations };
  } catch {
    return { ok: false, error: "Failed to reach Square API" };
  }
}
