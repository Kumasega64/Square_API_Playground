export type DummyCartItem = {
  name: string;
  description: string;
  quantity: number;
  /** Price per unit in cents */
  amountCents: number;
  currency: string;
};

export type DummyCartShipping = {
  name: string;
  amountCents: number;
  currency: string;
};

export type DummyCart = {
  id: string;
  label: string;
  items: DummyCartItem[];
  shipping: DummyCartShipping;
};

/** Static cart for Square Hosted Checkout API test runs. */
export const DUMMY_CART: DummyCart = {
  id: "dummy-cart-001",
  label: "Square API Playground test cart",
  items: [
    {
      name: "Sandbox Test Hoodie",
      description: "Dummy line item #1 for hosted checkout testing.",
      quantity: 1,
      amountCents: 3499,
      currency: "USD",
    },
    {
      name: "Sandbox Test Mug",
      description: "Dummy line item #2 — quantity 2 at $12.99 each.",
      quantity: 2,
      amountCents: 1299,
      currency: "USD",
    },
  ],
  shipping: {
    name: "Standard Shipping",
    amountCents: 599,
    currency: "USD",
  },
};

export function formatCartMoney(amountCents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amountCents / 100);
}

export function getDummyCartSubtotal(cart: DummyCart): {
  amountCents: number;
  currency: string;
} {
  const currency = cart.items[0]?.currency ?? "USD";
  const amountCents = cart.items.reduce(
    (sum, item) => sum + item.amountCents * item.quantity,
    0
  );
  return { amountCents, currency };
}

export function formatDummyCartSubtotal(cart: DummyCart): string {
  const { amountCents, currency } = getDummyCartSubtotal(cart);
  return formatCartMoney(amountCents, currency);
}

export function getDummyCartTotal(cart: DummyCart): {
  amountCents: number;
  currency: string;
} {
  const subtotal = getDummyCartSubtotal(cart);
  return {
    amountCents: subtotal.amountCents + cart.shipping.amountCents,
    currency: subtotal.currency,
  };
}

export function formatDummyCartTotal(cart: DummyCart): string {
  const { amountCents, currency } = getDummyCartTotal(cart);
  return formatCartMoney(amountCents, currency);
}
