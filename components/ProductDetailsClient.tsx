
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

type ProductOptionValue = {
  id: string;
  value: string;
  images: ProductImage[];
};

type ProductOption = {
  id: string;
  name: string;
  is_image_option: boolean;
  values: ProductOptionValue[];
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
    option_value: ProductOptionValue;
  }[];
};

type ProductDetailsClientProps = {
  productId: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
};

export default function ProductDetailsClient({
  productId,
  slug,
  name,
  shortDescription,
  description,
  images,
  options,
  variants,
}: ProductDetailsClientProps) {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();

  const [addedToCart, setAddedToCart] = useState(false);

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >(() => {
    const initialVariant = variants.find((variant) => variant.is_active);
    const initialSelections: Record<string, string> = {};

    options.forEach((option) => {
      const variantSelection = initialVariant?.option_selections.find(
        (selection) => selection.option_id === option.id
      );

      initialSelections[option.id] =
        variantSelection?.option_value_id ?? option.values[0]?.id ?? "";
    });

    return initialSelections;
  });

  const [selectedImageId, setSelectedImageId] = useState<string | null>(
    null
  );

  const activeVariants = useMemo(
    () => variants.filter((variant) => variant.is_active),
    [variants]
  );

  const selectedVariant = useMemo(
    () =>
      activeVariants.find((variant) =>
        options.every((option) =>
          variant.option_selections.some(
            (selection) =>
              selection.option_id === option.id &&
              selection.option_value_id === selectedOptions[option.id]
          )
        )
      ) ?? null,
    [activeVariants, options, selectedOptions]
  );

  const imageOption = options.find((option) => option.is_image_option);

  const selectedImageOptionValue = imageOption
    ? imageOption.values.find(
        (value) => value.id === selectedOptions[imageOption.id]
      )
    : undefined;

  const textureImages = selectedImageOptionValue?.images ?? [];

  const galleryImages =
    textureImages.length > 0 ? textureImages : images;

  const sortedImages = [...galleryImages].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const mainImage =
    sortedImages.find((image) => image.id === selectedImageId) ??
    sortedImages.find((image) => image.is_primary) ??
    sortedImages[0];

  function isValueAvailable(
    option: ProductOption,
    value: ProductOptionValue
  ) {
    return activeVariants.some(
      (variant) =>
        variant.option_selections.some(
          (selection) =>
            selection.option_id === option.id &&
            selection.option_value_id === value.id
        ) &&
        options.every((otherOption) => {
          if (otherOption.id === option.id) return true;

          return variant.option_selections.some(
            (selection) =>
              selection.option_id === otherOption.id &&
              selection.option_value_id === selectedOptions[otherOption.id]
          );
        })
    );
  }

  function selectOption(option: ProductOption, valueId: string) {
    setSelectedOptions((current) => ({
      ...current,
      [option.id]: valueId,
    }));

    setAddedToCart(false);

    if (option.is_image_option) {
      setSelectedImageId(null);
    }
  }

  function handleAddToCart() {
    if (
      !selectedVariant ||
      selectedVariant.stock_quantity <= 0 ||
      !selectedVariant.is_active
    ) {
      return;
    }

    const selectedOptionDetails = options.map((option) => {
      const selectedValue = option.values.find(
        (value) => value.id === selectedOptions[option.id]
      );

      return {
        name: option.name,
        value: selectedValue?.value ?? "",
      };
    });

    addToCart({
      productId,
      slug,
      name,
      variantId: selectedVariant.id,
      sku: selectedVariant.sku,
      price: Number(selectedVariant.price),
      image: mainImage?.image_url ?? images[0]?.image_url ?? "",
      selectedOptions: selectedOptionDetails,
    });

    setAddedToCart(true);
  }

  const price = selectedVariant
    ? Number(selectedVariant.price)
    : null;

  const compareAtPrice =
    selectedVariant?.compare_at_price !== null &&
    selectedVariant?.compare_at_price !== undefined
      ? Number(selectedVariant.compare_at_price)
      : null;

  return (
    <div className="grid grid-cols-1 gap-8 bg-[#FFF8EF] text-[#4B2E1E] md:grid-cols-2 md:gap-14">

      {/* Product image gallery */}
      <div>
        <div className="aspect-[3/4] overflow-hidden bg-[#FFF8EF]">
          {mainImage && (
            <img
              key={mainImage.id}
              src={mainImage.image_url}
              alt={mainImage.alt_text ?? name}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              className="block h-full w-full object-cover"
              style={{
                imageRendering: "auto",
                backfaceVisibility: "hidden",
                transform: "translateZ(0)",
              }}
            />
          )}
        </div>

        {sortedImages.length > 1 && (
          <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
            {sortedImages.map((image) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setSelectedImageId(image.id)}
                aria-label={`View ${image.alt_text ?? "product image"}`}
                aria-pressed={mainImage?.id === image.id}
                className={`aspect-square overflow-hidden border-2 ${
                  mainImage?.id === image.id
                    ? "border-[#D6B477]"
                    : "border-[#D6B477]/40"
                }`}
              >
                <img
                  src={image.image_url}
                  alt={image.alt_text ?? name}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="block h-full w-full object-cover"
                  style={{ imageRendering: "auto" }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product information */}
      <div className="flex flex-col text-[#4B2E1E]">
        <h1 className="text-2xl font-semibold text-[#4B2E1E] md:text-3xl">
          {name}
        </h1>

        {shortDescription && (
          <p className="mt-3 text-sm leading-relaxed text-[#4B2E1E]/80 md:text-base">
            {shortDescription}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {price !== null ? (
            <span className="text-xl font-bold text-[#4B2E1E] md:text-2xl">
              {formatPrice(price)}
            </span>
          ) : (
            <span className="text-sm text-[#4B2E1E]/70">
              No available variant
            </span>
          )}

          {compareAtPrice !== null &&
            price !== null &&
            compareAtPrice > price && (
              <span className="text-base text-[#4B2E1E]/50 line-through">
                {formatPrice(compareAtPrice)}
              </span>
            )}
        </div>

        {/* Dynamic product options */}
        <div className="mt-7 space-y-6">
          {options.map((option) => (
            <div key={option.id}>
              <h3 className="mb-3 text-sm font-semibold capitalize text-[#4B2E1E]">
                {option.name}
                <span className="ml-2 font-normal text-[#0B3D2E]">
                  {option.values.find(
                    (value) => value.id === selectedOptions[option.id]
                  )?.value ?? ""}
                </span>
              </h3>

              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => {
                  const selected =
                    selectedOptions[option.id] === value.id;

                  const available = isValueAvailable(option, value);

                  return (
                    <button
                      key={value.id}
                      type="button"
                      disabled={!available}
                      onClick={() => selectOption(option, value.id)}
                      aria-pressed={selected}
                      className={`border px-4 py-2 text-sm capitalize transition ${
                        selected
                          ? "border-[#D6B477] bg-[#0B3D2E] text-[#FFF8EF]"
                          : "border-[#D6B477] bg-[#FFF8EF] text-[#4B2E1E] hover:bg-[#D6B477]/20"
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {value.value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected variant information */}
        {selectedVariant ? (
          <div className="mt-6 space-y-2 text-sm text-[#4B2E1E]/80">
            <p>SKU: {selectedVariant.sku}</p>

            <p>
              {selectedVariant.stock_quantity > 0
                ? `${selectedVariant.stock_quantity} available`
                : "Out of stock"}
            </p>
          </div>
        ) : (
          <p className="mt-6 border border-[#D6B477] bg-[#FFF8EF] p-3 text-sm text-[#4B2E1E]">
            This combination is unavailable. Please select another option.
          </p>
        )}

        {/* Add to cart */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={
            !selectedVariant ||
            selectedVariant.stock_quantity <= 0 ||
            !selectedVariant.is_active
          }
          className="mt-8 w-full bg-[#4B2E1E] py-4 text-sm font-semibold tracking-wider text-[#FFF8EF] transition-colors hover:bg-[#0B3D2E] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {addedToCart
            ? "ADDED TO CART ✓"
            : selectedVariant && selectedVariant.stock_quantity > 0
              ? "ADD TO CART"
              : "OUT OF STOCK"}
        </button>

        {/* Full description */}
        {description && (
          <div className="mt-10 border-t border-[#D6B477] pt-7">
            <h2 className="mb-3 text-lg font-semibold text-[#4B2E1E]">
              Product Description
            </h2>

            <p className="whitespace-pre-line text-sm leading-7 text-[#4B2E1E]/85">
              {description}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
