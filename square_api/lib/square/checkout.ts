import { randomUUID } from "crypto";
import type { DummyCart } from "./dummy-cart";
import { getSquareAccessToken, getSquareApiBase, getSquareHeaders } from "./config";

export type CreateHostedCheckoutResult =
  | {
      ok: true;
      paymentLinkId: string;
      orderId: string;
      checkoutUrl: string;
      longCheckoutUrl: string | null;
      raw: CreatePaymentLinkResponse;
    }
  | { ok: false; error: string; raw?: CreatePaymentLinkResponse };

type SquareMoney = {
  amount: number;
  currency: string;
};

type CreatePaymentLinkResponse = {
  payment_link?: {
    id?: string;
    order_id?: string;
    url?: string;
    long_url?: string;
  };
  errors?: { detail?: string; code?: string }[];
};

/** Creates a Square Hosted Checkout page from the dummy cart order. */
export async function createHostedCheckoutFromCart(
  cart: DummyCart,
  options: {
    locationId: string;
    redirectUrl: string;
  }
): Promise<CreateHostedCheckoutResult> {
  const token = getSquareAccessToken();
  if (!token) {
    return { ok: false, error: "SQUARE_ACCESS_TOKEN is not configured" };
  }

  const idempotencyKey = randomUUID();
  const currency = cart.items[0]?.currency ?? "USD";

  const body = {
    idempotency_key: idempotencyKey,
    description: cart.label,
    order: {
      location_id: options.locationId,
      line_items: cart.items.map((item) => ({
        name: item.name,
        quantity: String(item.quantity),
        item_type: "ITEM",
        base_price_money: {
          amount: item.amountCents,
          currency: item.currency || currency,
        } satisfies SquareMoney,
      })),
    },
    payment_note: `Dummy cart checkout test (${cart.id})`,
    checkout_options: {
      redirect_url: options.redirectUrl,
      ask_for_shipping_address: true,
      shipping_fee: {
        name: cart.shipping.name,
        charge: {
          amount: cart.shipping.amountCents,
          currency: cart.shipping.currency || currency,
        },
      },
    },
    pre_populated_data: {
      buyer_email: "buyer@example.com",
      buyer_address: {
        address_line_1: "1455 Market St",
        locality: "San Francisco",
        administrative_district_level_1: "CA",
        postal_code: "94103",
        country: "US",
      },
    },
  };

  try {
    const res = await fetch(`${getSquareApiBase()}/online-checkout/payment-links`, {
      method: "POST",
      headers: getSquareHeaders(),
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = (await res.json()) as CreatePaymentLinkResponse;

    if (!res.ok || data.errors?.length) {
      const detail =
        data.errors?.map((e) => e.detail ?? e.code).join("; ") ||
        `HTTP ${res.status}`;
      return { ok: false, error: detail, raw: data };
    }

    const checkoutUrl = data.payment_link?.url;
    if (!checkoutUrl) {
      return {
        ok: false,
        error: "Square did not return a checkout URL",
        raw: data,
      };
    }

    return {
      ok: true,
      paymentLinkId: data.payment_link?.id ?? "",
      orderId: data.payment_link?.order_id ?? "",
      checkoutUrl,
      longCheckoutUrl: data.payment_link?.long_url ?? null,
      raw: data,
    };
  } catch {
    return { ok: false, error: "Failed to reach Square Checkout API" };
  }
}
