
"use client";

import { useMemo } from "react";
import type { ProductOptionDraft } from "./ProductOptionsEditor";

export type ProductVariantDraft = {
  id?: string;
  sku: string;
  price: string;
  compare_at_price: string;
  stock_quantity: number;
  is_active: boolean;
  option_values: Record<string, string>;
};

type ProductVariantsEditorProps = {
  options: ProductOptionDraft[];
  variants: ProductVariantDraft[];
  onChange: (variants: ProductVariantDraft[]) => void;
};

function getCombinationKey(values: Record<string, string>) {
  return JSON.stringify(
    Object.entries(values).sort(([a], [b]) => a.localeCompare(b))
  );
}

function generateCombinations(
  options: ProductOptionDraft[]
): Record<string, string>[] {
  if (options.length === 0) {
    return [{}];
  }

  if (
    options.some(
      (option) =>
        !option.name.trim() ||
        option.values.length === 0 ||
        option.values.some((item) => !item.value.trim())
    )
  ) {
    return [];
  }

  return options.reduce<Record<string, string>[]>(
    (combinations, option) =>
      combinations.flatMap((combination) =>
        option.values.map((item) => ({
          ...combination,
          [option.name.trim()]: item.value,
        }))
      ),
    [{}]
  );
}

export default function ProductVariantsEditor({
  options,
  variants,
  onChange,
}: ProductVariantsEditorProps) {
  const combinations = useMemo(
    () => generateCombinations(options),
    [options]
  );

  function generateVariants() {
    const existingVariants = new Map(
      variants.map((variant) => [
        getCombinationKey(variant.option_values),
        variant,
      ])
    );

    const generated = combinations.map((optionValues) => {
      const existing = existingVariants.get(
        getCombinationKey(optionValues)
      );

      return existing
        ? {
            ...existing,
            option_values: optionValues,
          }
        : {
            sku: "",
            price: "",
            compare_at_price: "",
            stock_quantity: 0,
            is_active: true,
            option_values: optionValues,
          };
    });

    onChange(generated);
  }

  function updateVariant(
    index: number,
    field: keyof ProductVariantDraft,
    value: string | number | boolean
  ) {
    onChange(
      variants.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Product Variants
          </h2>

          <p className="mt-1 text-sm leading-5 text-gray-500">
            Generate combinations and manage their individual prices,
            SKUs and stock quantities.
          </p>
        </div>

        <button
          type="button"
          onClick={generateVariants}
          disabled={combinations.length === 0}
          className="w-full rounded-lg bg-[#5a0f2a] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#451020] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          Generate Variants
        </button>
      </div>

      {combinations.length === 0 && (
        <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Add a name and at least one value to every product option
          before generating variants.
        </p>
      )}

      {variants.length > 0 && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-800">
              Generated Variants
            </h3>

            <span className="text-xs text-gray-500">
              {variants.length} variant(s)
            </span>
          </div>

          {variants.map((variant, index) => (
            <div
              key={
                variant.id ??
                getCombinationKey(variant.option_values)
              }
              className="rounded-lg border border-gray-200 p-4"
            >
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {Object.entries(variant.option_values).length > 0 ? (
                  Object.entries(variant.option_values).map(
                    ([name, value]) => (
                      <span
                        key={name}
                        className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700"
                      >
                        {name}: {value}
                      </span>
                    )
                  )
                ) : (
                  <span className="text-sm font-medium text-gray-700">
                    Default Variant
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={variant.sku}
                    onChange={(event) =>
                      updateVariant(index, "sku", event.target.value)
                    }
                    placeholder="e.g. WIG-001"
                    maxLength={100}
                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={variant.price}
                    onChange={(event) =>
                      updateVariant(index, "price", event.target.value)
                    }
                    placeholder="e.g. 85000"
                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Compare-at Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={variant.compare_at_price}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "compare_at_price",
                        event.target.value
                      )
                    }
                    placeholder="Optional"
                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={variant.stock_quantity}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "stock_quantity",
                        Math.max(0, Number(event.target.value))
                      )
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
                  />
                </div>
              </div>

              <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={variant.is_active}
                  onChange={(event) =>
                    updateVariant(
                      index,
                      "is_active",
                      event.target.checked
                    )
                  }
                  className="h-4 w-4 accent-[#5a0f2a]"
                />
                Variant is active
              </label>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
