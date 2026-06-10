import { NextResponse } from "next/server";
import { verifySquareConnection } from "@/lib/square/auth";
import { createHostedCheckoutFromCart } from "@/lib/square/checkout";
import { DUMMY_CART, formatDummyCartSubtotal, formatDummyCartTotal } from "@/lib/square/dummy-cart";
import { hasSquareAccessToken } from "@/lib/square/config";

export async function POST(req: Request) {
  if (!hasSquareAccessToken()) {
    return NextResponse.json(
      { ok: false, error: "SQUARE_ACCESS_TOKEN is not configured" },
      { status: 500 }
    );
  }

  const authResult = await verifySquareConnection();
  if (!authResult.ok) {
    return NextResponse.json({ ok: false, error: authResult.error }, { status: 401 });
  }

  const locationId = authResult.locations[0]?.id;
  if (!locationId) {
    return NextResponse.json(
      { ok: false, error: "No Square location found for this token" },
      { status: 400 }
    );
  }

  const origin = new URL(req.url).origin;
  const checkoutResult = await createHostedCheckoutFromCart(DUMMY_CART, {
    locationId,
    redirectUrl: `${origin}/checkout-test?paid=1`,
  });

  if (!checkoutResult.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: checkoutResult.error,
        cart: DUMMY_CART,
        raw: checkoutResult.raw,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    cart: DUMMY_CART,
    subtotal: formatDummyCartSubtotal(DUMMY_CART),
    total: formatDummyCartTotal(DUMMY_CART),
    shipping: DUMMY_CART.shipping,
    location: authResult.locations[0],
    paymentLinkId: checkoutResult.paymentLinkId,
    orderId: checkoutResult.orderId,
    checkoutUrl: checkoutResult.checkoutUrl,
    longCheckoutUrl: checkoutResult.longCheckoutUrl,
    raw: checkoutResult.raw,
  });
}
