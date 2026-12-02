
"use client";

import { useMemo, useState } from "react";
import { useCart } from "./CartProvider";
import { useCurrency } from "./CurrencyProvider";

type ProductImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

type OptionValue = {
  id: string;
  value: string;
  images: ProductImage[];
};

type ProductOption = {
  id: string;
  name: string;
  is_image_option: boolean;
  values: OptionValue[];
};

type ProductVariant = {
  id: string;
  sku: string;
  price: number | string;
  compare_at_price: number | string | null;
  stock_quantity: number;
  is_active: boolean;
  option_selections: {
    option_id: string;
    option_value_id: string;
    option_value: OptionValue;
  }[];
};

type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
};

export default function QuickAddButton({
  slug,
}: {
  slug: string;
}) {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [added, setAdded] = useState(false);

  const activeVariants = useMemo(
    () => product?.variants.filter((variant) => variant.is_active) ?? [],
    [product]
  );

  const selectedVariant = useMemo(() => {
    if (!product) return null;

    return (
      activeVariants.find((variant) =>
        product.options.every((option) =>
          variant.option_selections.some(
            (selection) =>
              selection.option_id === option.id &&
              selection.option_value_id === selectedOptions[option.id]
          )
        )
      ) ?? null
    );
  }, [product, activeVariants, selectedOptions]);

  const mainImage = useMemo(() => {
    if (!product) return null;

    const imageOption = product.options.find(
      (option) => option.is_image_option
    );

    const selectedValue = imageOption
      ? imageOption.values.find(
          (value) => value.id === selectedOptions[imageOption.id]
        )
      : undefined;

    const gallery = selectedValue?.images.length
      ? selectedValue.images
      : product.images;

    const sorted = [...gallery].sort(
      (a, b) => a.sort_order - b.sort_order
    );

    return (
      sorted.find((image) => image.is_primary) ??
      sorted[0] ??
      product.images[0]
    );
  }, [product, selectedOptions]);

  async function openQuickAdd() {
    setIsOpen(true);
    setError("");
    setAdded(false);

    if (product) return;

    setLoading(true);

    try {
      const response = await fetch(
        `/api/v1/products/${encodeURIComponent(slug)}`
      );

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "This product is no longer available."
            : "Unable to load product options. Please try again."
        );
      }

      const data: ProductDetail = await response.json();

      if (!data.variants?.some((variant) => variant.is_active)) {
        throw new Error("This product currently has no available variants.");
      }

      const initialVariant = data.variants.find(
        (variant) => variant.is_active
      );

      const initialSelections: Record<string, string> = {};

      data.options.forEach((option) => {
        const selection = initialVariant?.option_selections.find(
          (item) => item.option_id === option.id
        );

        initialSelections[option.id] =
          selection?.option_value_id ?? option.values[0]?.id ?? "";
      });

      setProduct(data);
      setSelectedOptions(initialSelections);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function isValueAvailable(
    option: ProductOption,
    value: OptionValue
  ) {
    return activeVariants.some(
      (variant) =>
        variant.stock_quantity > 0 &&
        variant.option_selections.some(
          (selection) =>
            selection.option_id === option.id &&
            selection.option_value_id === value.id
        ) &&
        product!.options.every((otherOption) => {
          if (otherOption.id === option.id) return true;

          return variant.option_selections.some(
            (selection) =>
              selection.option_id === otherOption.id &&
              selection.option_value_id === selectedOptions[otherOption.id]
          );
        })
    );
  }

  function handleAddToCart() {
    if (
      !product ||
      !selectedVariant ||
      selectedVariant.stock_quantity <= 0
    ) {
      return;
    }

    const optionDetails = product.options.map((option) => ({
      name: option.name,
      value:
        option.values.find(
          (value) => value.id === selectedOptions[option.id]
        )?.value ?? "",
    }));

    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      variantId: selectedVariant.id,
      sku: selectedVariant.sku,
      price: Number(selectedVariant.price),
      image: mainImage?.image_url ?? product.images[0]?.image_url ?? "",
      selectedOptions: optionDetails,
    });

    setAdded(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openQuickAdd}
        className="mt-3 w-full bg-[#5a0f2a] hover:bg-[#741b3a] text-white py-2.5 px-3 text-xs sm:text-sm font-semibold tracking-wider transition-colors"
      >
        QUICK ADD
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick add product"
            className="relative bg-white w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-7 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close quick add"
              className="absolute top-3 right-4 text-2xl text-gray-500 hover:text-black"
            >
              ×
            </button>

            <h2 className="text-lg font-semibold text-[#5a0f2a] pr-8">
              QUICK ADD TO BAG
            </h2>

            {loading && (
              <p className="py-10 text-center text-sm text-gray-500">
                Loading product options...
              </p>
            )}

            {error && (
              <p className="mt-5 text-sm text-red-600">{error}</p>
            )}

            {product && !loading && (
              <>
                <div className="flex gap-4 mt-5">
                  {mainImage && (
                    <img
                      src={mainImage.image_url}
                      alt={product.name}
                      className="w-24 h-28 object-cover bg-[#f8f5f3]"
                    />
                  )}

                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-gray-900">
                      {product.name}
                    </h3>

                    {selectedVariant && (
                      <p className="mt-2 text-lg font-bold text-[#7a1a3a]">
                        {formatPrice(Number(selectedVariant.price))}
                      </p>
                    )}

                    {selectedVariant?.compare_at_price != null &&
                      Number(selectedVariant.compare_at_price) >
                        Number(selectedVariant.price) && (
                        <p className="text-sm text-gray-400 line-through">
                          {formatPrice(
                            Number(selectedVariant.compare_at_price)
                          )}
                        </p>
                      )}
                  </div>
                </div>

                <div className="mt-6 space-y-5">
                  {product.options.map((option) => (
                    <div key={option.id}>
                      <h4 className="text-sm font-semibold text-gray-900 mb-3 capitalize">
                        {option.name}
                        <span className="ml-2 font-normal text-gray-500">
                          {option.values.find(
                            (value) =>
                              value.id === selectedOptions[option.id]
                          )?.value ?? ""}
                        </span>
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        {option.values.map((value) => {
                          const selected =
                            selectedOptions[option.id] === value.id;

                          const available = isValueAvailable(
                            option,
                            value
                          );

                          return (
                            <button
                              key={value.id}
                              type="button"
                              disabled={!available}
                              onClick={() => {
                                setSelectedOptions((current) => ({
                                  ...current,
                                  [option.id]: value.id,
                                }));
                                setAdded(false);
                              }}
                              aria-pressed={selected}
                              className={`border px-3 py-2 text-sm capitalize transition ${
                                selected
                                  ? "border-[#5a0f2a] bg-[#5a0f2a] text-white"
                                  : "border-gray-300 text-gray-700"
                              } disabled:opacity-30 disabled:cursor-not-allowed`}
                            >
                              {value.value}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedVariant ? (
                  <p className="mt-5 text-sm text-gray-600">
                    {selectedVariant.stock_quantity > 0
                      ? `${selectedVariant.stock_quantity} available`
                      : "Out of stock"}
                  </p>
                ) : (
                  <p className="mt-5 text-sm text-red-600">
                    This combination is unavailable.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={
                    !selectedVariant ||
                    selectedVariant.stock_quantity <= 0
                  }
                  className={`mt-5 w-full py-3 text-sm font-semibold tracking-wider text-white transition ${
                    added
                      ? "bg-green-700"
                      : "bg-[#5a0f2a] hover:bg-[#741b3a]"
                  } disabled:bg-gray-400`}
                >
                  {added
                    ? "ADDED TO CART ✓"
                    : selectedVariant && selectedVariant.stock_quantity > 0
                      ? "ADD TO CART"
                      : "OUT OF STOCK"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
