
"use client";

import Link from "next/link";
import { useCart } from "../../components/CartProvider";
import { useCurrency } from "../../components/CurrencyProvider";

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    hydrated,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const { formatPrice } = useCurrency();

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.25em] text-[#B18B50]">
              HOUSE OF ELYSIAN
            </p>

            <h1 className="text-2xl font-semibold text-[#4B2E1E] md:text-3xl">
              YOUR SHOPPING BAG
            </h1>

            <p className="mt-2 text-sm text-[#4B2E1E]/70">
              {hydrated
                ? `${itemCount} ${itemCount === 1 ? "item" : "items"} in your bag`
                : "Loading your shopping bag..."}
            </p>
          </div>

          <Link
            href="/"
            className="text-sm font-medium text-[#0B3D2E] underline underline-offset-4"
          >
            Continue shopping
          </Link>
        </div>

        {!hydrated ? (
          <div className="border-t border-[#D6B477]/50 py-20 text-center">
            <p className="text-sm text-[#4B2E1E]/70">
              Loading your shopping bag...
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="border-t border-[#D6B477]/50 py-20 text-center">
            <div className="mb-5 text-5xl">🛍️</div>

            <h2 className="text-xl font-semibold text-[#4B2E1E]">
              Your bag is empty
            </h2>

            <p className="mt-2 text-sm text-[#4B2E1E]/70">
              You haven't added any pieces to your bag yet.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block bg-[#0B3D2E] px-8 py-3 text-sm font-semibold tracking-wide text-[#FFF8EF] transition hover:bg-[#4B2E1E]"
            >
              EXPLORE THE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 border-t border-[#D6B477]/50 pt-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-semibold text-[#4B2E1E]">
                  Shopping Bag
                </h2>

                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-[#0B3D2E] underline hover:opacity-75"
                >
                  Clear bag
                </button>
              </div>

              <div className="divide-y divide-[#D6B477]/40">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex gap-4 py-6 sm:gap-6"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      className="h-32 w-24 flex-shrink-0 overflow-hidden border border-[#D6B477]/40 bg-[#F3EADF] sm:h-40 sm:w-32"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-sm font-medium text-[#4B2E1E] hover:text-[#0B3D2E] sm:text-base"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-xs text-[#4B2E1E]/60">
                        SKU: {item.sku}
                      </p>

                      {item.selectedOptions.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {item.selectedOptions.map((option) => (
                            <p
                              key={option.name}
                              className="text-xs text-[#4B2E1E]/70"
                            >
                              {option.name}: {option.value}
                            </p>
                          ))}
                        </div>
                      )}

                      <p className="mt-3 font-semibold text-[#4B2E1E]">
                        {formatPrice(item.price)} each
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-4">
                        <div className="flex items-center border border-[#D6B477]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            className="h-9 w-9 text-[#4B2E1E] disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span className="w-9 text-center text-sm text-[#4B2E1E]">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity + 1)
                            }
                            className="h-9 w-9 text-[#4B2E1E]"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.variantId)}
                          className="text-xs text-[#0B3D2E] underline hover:opacity-75"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="mb-1 text-xs text-[#4B2E1E]/60">
                        Item total
                      </p>
                      <p className="font-semibold text-[#4B2E1E]">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-1">
              <div className="border border-[#D6B477]/50 bg-white p-5 sm:p-6">
                <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-[#B18B50]">
                  HOUSE OF ELYSIAN
                </p>

                <h2 className="mb-6 text-lg font-semibold text-[#4B2E1E]">
                  ORDER SUMMARY
                </h2>

                <div className="mb-6 space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#4B2E1E]">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-[#4B2E1E]/60">
                          {item.quantity} × {formatPrice(item.price)}
                        </p>
                      </div>

                      <span className="whitespace-nowrap font-semibold text-[#4B2E1E]">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#D6B477]/40 pt-4">
                  <div className="mb-4 flex justify-between text-sm">
                    <span className="text-[#4B2E1E]/70">Total items</span>
                    <span className="font-medium text-[#4B2E1E]">
                      {itemCount}
                    </span>
                  </div>

                  <div className="mb-4 flex justify-between text-sm">
                    <span className="text-[#4B2E1E]/70">Subtotal</span>
                    <span className="font-semibold text-[#4B2E1E]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  <div className="border-t border-[#D6B477]/40 pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#4B2E1E]">
                        Shipping
                      </span>
                      <span className="font-bold text-[#0B3D2E]">
                        FREE
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#4B2E1E]/65">
                      Free shipping is currently available to all destinations
                      during our payment testing.
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#D6B477]/40 pt-5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#4B2E1E]">
                      Estimated total
                    </span>

                    <span className="text-lg font-bold text-[#4B2E1E]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#4B2E1E]/65">
                    Your order total currently includes free shipping.
                    The final amount will be confirmed when your order is
                    created at checkout.
                  </p>
                </div>

                <Link
                  href="/checkout"
                  className="mt-7 block w-full bg-[#0B3D2E] py-4 text-center text-sm font-semibold tracking-wide text-[#FFF8EF] transition hover:bg-[#4B2E1E]"
                >
                  PROCEED TO CHECKOUT
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
