const SQUARE_VERSION = "2025-01-23";

export function getSquareAccessToken(): string | undefined {
  const appToken = process.env.SQUARE_ACCESS_TOKEN?.trim();
  // OAuth token for a sandbox test store (e.g. dummy / TCG store)
  const autoToken =
    process.env.SQUARE_AUTO_ACCESS_TOKEN?.trim() ||
    process.env.auot?.trim();

  if (isSquareSandbox() && autoToken) return autoToken;
  return appToken || undefined;
}

export function isSquareSandbox(): boolean {
  const env = process.env.SQUARE_ENV?.trim().toLowerCase();
  return env === "sandbox" || env === "development";
}

export function getSquareApiBase(): string {
  return isSquareSandbox()
    ? "https://connect.squareupsandbox.com/v2"
    : "https://connect.squareup.com/v2";
}

export function getSquareHeaders(
  extra?: HeadersInit
): Record<string, string> {
  const token = getSquareAccessToken();
  return {
    "Content-Type": "application/json",
    "Square-Version": SQUARE_VERSION,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra as Record<string, string> | undefined),
  };
}

export function hasSquareAccessToken(): boolean {
  return Boolean(getSquareAccessToken());
}
