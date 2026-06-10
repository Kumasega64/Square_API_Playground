import Link from "next/link";
import { headers } from "next/headers";
import { verifySquareConnection } from "@/lib/square/auth";
import { createHostedCheckoutFromCart } from "@/lib/square/checkout";
import {
  DUMMY_CART,
  formatCartMoney,
  formatDummyCartSubtotal,
  formatDummyCartTotal,
} from "@/lib/square/dummy-cart";
import { hasSquareAccessToken, isSquareSandbox } from "@/lib/square/config";

type PageProps = {
  searchParams: Promise<{ paid?: string }>;
};

export default async function CheckoutTestPage({ searchParams }: PageProps) {
  const { paid } = await searchParams;
  const paidSuccess = paid === "1";

  if (!hasSquareAccessToken()) {
    return (
      <SetupMessage message="Add SQUARE_ACCESS_TOKEN (or auot / SQUARE_AUTO_ACCESS_TOKEN) to square_api/.env.local, then restart the dev server." />
    );
  }

  const authResult = await verifySquareConnection();
  if (!authResult.ok) {
    return <SetupMessage message={`Square auth failed: ${authResult.error}`} />;
  }

  const location = authResult.locations[0];
  if (!location) {
    return <SetupMessage message="No Square location found for this token." />;
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const origin = `${protocol}://${host}`;

  const checkoutResult = await createHostedCheckoutFromCart(DUMMY_CART, {
    locationId: location.id,
    redirectUrl: `${origin}/checkout-test?paid=1`,
  });

  return (
    <div className="min-h-full flex-1 bg-white px-6 py-8 font-sans dark:bg-black">
      <main className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500">
              Hosted checkout test · {isSquareSandbox() ? "Sandbox" : "Production"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Dummy cart → Square Checkout
            </h1>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            ← Back to catalog
          </Link>
        </div>

        {paidSuccess && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
            Returned from Square checkout (redirect URL hit). Check your Square
            sandbox dashboard for the payment.
          </div>
        )}

        <section className="mb-6 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-sm font-medium uppercase tracking-widest text-zinc-500">
            Dummy cart ({DUMMY_CART.items.length} items)
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {DUMMY_CART.items.map((item) => (
              <li
                key={item.name}
                className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">
                      {item.name}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {item.description}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {formatCartMoney(item.amountCents, item.currency)} ×{" "}
                    {item.quantity}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 text-right text-sm">
            <p className="text-zinc-600 dark:text-zinc-400">
              Subtotal: {formatDummyCartSubtotal(DUMMY_CART)}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              {DUMMY_CART.shipping.name}:{" "}
              {formatCartMoney(
                DUMMY_CART.shipping.amountCents,
                DUMMY_CART.shipping.currency
              )}
            </p>
            <p className="font-semibold text-zinc-900 dark:text-zinc-50">
              Total (incl. shipping): {formatDummyCartTotal(DUMMY_CART)}
            </p>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Square checkout will collect a shipping address and add the shipping
            fee as a service charge on the hosted page.
          </p>
        </section>

        <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-sm font-medium uppercase tracking-widest text-zinc-500">
            CreatePaymentLink result
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Location: {location.name} ({location.id})
          </p>

          {!checkoutResult.ok ? (
            <p className="mt-4 text-sm text-red-600 dark:text-red-400">
              {checkoutResult.error}
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              <a
                href={checkoutResult.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Open Square Hosted Checkout →
              </a>
              <p className="break-all font-mono text-xs text-zinc-500">
                {checkoutResult.checkoutUrl}
              </p>
              {checkoutResult.longCheckoutUrl && (
                <p className="break-all font-mono text-xs text-zinc-500">
                  Long URL: {checkoutResult.longCheckoutUrl}
                </p>
              )}
              <p className="text-xs text-zinc-500">
                Payment link ID: {checkoutResult.paymentLinkId} · Order ID:{" "}
                {checkoutResult.orderId}
              </p>
            </div>
          )}

          <details className="mt-6">
            <summary className="cursor-pointer text-sm text-zinc-600 dark:text-zinc-400">
              Raw API response
            </summary>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-zinc-950 p-4 text-xs text-zinc-100">
              {JSON.stringify(checkoutResult.raw ?? checkoutResult, null, 2)}
            </pre>
          </details>

          <p className="mt-6 text-xs text-zinc-500">
            API route:{" "}
            <code className="font-mono">POST /api/checkout</code> — same dummy
            cart, returns JSON for curl/Postman tests.
          </p>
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
          Checkout test setup
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      </div>
    </div>
  );
}
