
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import ProductImageUploader, {
  type SelectedProductImage,
} from "../../new/ProductImageUploader";

import ProductOptionsEditor, {
  type ProductOptionDraft,
} from "../../new/ProductOptionsEditor";

import ProductVariantsEditor, {
  type ProductVariantDraft,
} from "../../new/ProductVariantsEditor";

import { uploadProductImages } from "../../new/upload-product-images";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

type ProductImage = {
  id: string;
  image_url: string;
  storage_path: string | null;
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
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_active: boolean;
  option_selections: {
    option_id: string;
    option_value_id: string;
  }[];
};

type Product = {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  category_id: string | null;
  is_active: boolean;
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
};

function mapImage(image: ProductImage): SelectedProductImage {
  return {
    id: image.id,
    previewUrl: image.image_url,
    imageUrl: image.image_url,
    storagePath: image.storage_path,
    altText: image.alt_text ?? "",
    isPrimary: image.is_primary,
  };
}

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const [productImages, setProductImages] = useState<
    SelectedProductImage[]
  >([]);

  const [productOptions, setProductOptions] = useState<
    ProductOptionDraft[]
  >([]);

  const [productVariants, setProductVariants] = useState<
    ProductVariantDraft[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSuccess, setSubmissionSuccess] = useState("");

  useEffect(() => {
    async function loadProduct() {
      try {
        setLoading(true);
        setPageError("");

        const [productResponse, categoryResponse] = await Promise.all([
          fetch(`/api/admin/products/${productId}`),
          fetch("/api/admin/categories?is_active=true"),
        ]);

        const productData = await productResponse.json();
        const categoryData = await categoryResponse.json();

        if (!productResponse.ok) {
          throw new Error(
            productData.detail || "Unable to load product."
          );
        }

        if (!categoryResponse.ok) {
          throw new Error(
            categoryData.detail || "Unable to load categories."
          );
        }

        const product = productData as Product;
        const loadedCategories = categoryData as Category[];

        setCategories(loadedCategories);
        setName(product.name);
        setSlug(product.slug);
        setShortDescription(product.short_description ?? "");
        setDescription(product.description ?? "");
        setIsActive(product.is_active);
        setSelectedCategoryId(product.category_id ?? "");

        setProductImages(
          [...(product.images ?? [])]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map(mapImage)
        );

        const optionValueLookup = new Map<
          string,
          { optionName: string; value: string }
        >();

        const mappedOptions: ProductOptionDraft[] = (
          product.options ?? []
        ).map((option) => ({
          id: option.id,
          name: option.name,
          isImageOption: option.is_image_option,
          values: [...option.values]
            .sort((a, b) => {
              const first = a as ProductOptionValue & {
                sort_order?: number;
              };
              const second = b as ProductOptionValue & {
                sort_order?: number;
              };
              return (first.sort_order ?? 0) - (second.sort_order ?? 0);
            })
            .map((value) => {
              optionValueLookup.set(value.id, {
                optionName: option.name,
                value: value.value,
              });

              return {
                id: value.id,
                value: value.value,
                images: [...(value.images ?? [])]
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map(mapImage),
              };
            }),
        }));

        setProductOptions(mappedOptions);

        const mappedVariants: ProductVariantDraft[] = (
          product.variants ?? []
        ).map((variant) => {
          const optionValues: Record<string, string> = {};

          for (const selection of variant.option_selections ?? []) {
            const selectedValue = optionValueLookup.get(
              selection.option_value_id
            );

            if (selectedValue) {
              optionValues[selectedValue.optionName] =
                selectedValue.value;
            }
          }

          return {
            id: variant.id,
            sku: variant.sku,
            price: String(variant.price),
            compare_at_price:
              variant.compare_at_price == null
                ? ""
                : String(variant.compare_at_price),
            stock_quantity: variant.stock_quantity,
            is_active: variant.is_active,
            option_values: optionValues,
          };
        });

        setProductVariants(mappedVariants);
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : "Unable to load product."
        );
      } finally {
        setLoading(false);
      }
    }

    if (productId) {
      loadProduct();
    }
  }, [productId]);

  function handleNameChange(value: string) {
    setName(value);

    setSlug(
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
    );
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSubmissionError("");
    setSubmissionSuccess("");

    if (!name.trim()) {
      setSubmissionError("Product name is required.");
      return;
    }

    if (!slug.trim()) {
      setSubmissionError("Product URL slug is required.");
      return;
    }

    const normalizedOptions = productOptions.map((option) => ({
      name: option.name.trim(),
      is_image_option: option.isImageOption,
      values: option.values.map((item) => ({
        value: item.value.trim(),
      })),
    }));

    if (
      normalizedOptions.some(
        (option) =>
          !option.name ||
          option.values.length === 0 ||
          option.values.some((item) => !item.value)
      )
    ) {
      setSubmissionError(
        "Every product option must have a name and at least one value."
      );
      return;
    }

    const optionNames = normalizedOptions.map((option) =>
      option.name.toLowerCase()
    );

    if (new Set(optionNames).size !== optionNames.length) {
      setSubmissionError("Product option names must be unique.");
      return;
    }

    if (
      normalizedOptions.filter((option) => option.is_image_option)
        .length > 1
    ) {
      setSubmissionError(
        "Only one product option can control the product gallery."
      );
      return;
    }

    if (productVariants.length === 0) {
      setSubmissionError(
        "At least one product variant is required."
      );
      return;
    }

    const expectedCombinations: Record<string, string>[] =
      normalizedOptions.length === 0
        ? [{}]
        : normalizedOptions.reduce<Record<string, string>[]>(
            (combinations, option) =>
              combinations.flatMap((combination) =>
                option.values.map((item) => ({
                  ...combination,
                  [option.name]: item.value,
                }))
              ),
            [{}]
          );

    const combinationKey = (values: Record<string, string>) =>
      JSON.stringify(
        Object.entries(values).sort(([a], [b]) =>
          a.localeCompare(b)
        )
      );

    const expectedKeys = new Set(
      expectedCombinations.map(combinationKey)
    );

    const submittedKeys = productVariants.map((variant) =>
      combinationKey(variant.option_values)
    );

    if (
      productVariants.length !== expectedCombinations.length ||
      new Set(submittedKeys).size !== expectedCombinations.length ||
      submittedKeys.some((key) => !expectedKeys.has(key))
    ) {
      setSubmissionError(
        "Your variants do not match your current product options. Please click Generate Variants again."
      );
      return;
    }

    for (let index = 0; index < productVariants.length; index++) {
      const variant = productVariants[index];

      if (!variant.sku.trim()) {
        setSubmissionError(
          `Variant ${index + 1} needs a SKU.`
        );
        return;
      }

      if (
        !variant.price.trim() ||
        !Number.isFinite(Number(variant.price)) ||
        Number(variant.price) < 0
      ) {
        setSubmissionError(
          `Enter a valid price for variant ${index + 1}.`
        );
        return;
      }

      if (
        variant.compare_at_price.trim() &&
        (
          !Number.isFinite(Number(variant.compare_at_price)) ||
          Number(variant.compare_at_price) < 0
        )
      ) {
        setSubmissionError(
          `Enter a valid compare-at price for variant ${index + 1}.`
        );
        return;
      }

      if (
        !Number.isInteger(variant.stock_quantity) ||
        variant.stock_quantity < 0
      ) {
        setSubmissionError(
          `Enter a valid stock quantity for variant ${index + 1}.`
        );
        return;
      }
    }

    const skus = productVariants.map((variant) =>
      variant.sku.trim().toLowerCase()
    );

    if (new Set(skus).size !== skus.length) {
      setSubmissionError(
        "Every product variant must have a unique SKU."
      );
      return;
    }

    try {
      setSaving(true);

      const uploadedImages =
        await uploadProductImages(productImages);

      const uploadedOptions = await Promise.all(
        productOptions.map(async (option) => ({
          id: option.id,
          name: option.name.trim(),
          is_image_option: option.isImageOption,
          values: await Promise.all(
            option.values.map(async (item) => ({
              id: item.id,
              value: item.value.trim(),
              images: option.isImageOption
                ? await uploadProductImages(item.images)
                : [],
            }))
          ),
        }))
      );

      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        category_id: selectedCategoryId || null,
        is_active: isActive,
        images: uploadedImages,
        options: uploadedOptions,
        variants: productVariants.map((variant) => ({
          ...(variant.id ? { id: variant.id } : {}),
          sku: variant.sku.trim(),
          price: Number(variant.price),
          compare_at_price: variant.compare_at_price.trim()
            ? Number(variant.compare_at_price)
            : null,
          stock_quantity: variant.stock_quantity,
          is_active: variant.is_active,
          option_values: variant.option_values,
        })),
      };

      const response = await fetch(
        `/api/admin/products/${productId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to update product. Please check your information."
        );
      }

      setSubmissionSuccess(
        `${data.name || name} was updated successfully.`
      );

      router.refresh();
    } catch (error) {
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "Unable to update product."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Loading product information...
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {pageError}
        </div>

        <Link
          href={`/admin/products/${productId}`}
          className="inline-flex rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to Product
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <p className="text-sm font-medium text-[#5a0f2a]">
          PRODUCT MANAGEMENT
        </p>

        <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
          Edit Product
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Update product information, images, options and variants.
        </p>
      </div>

      <form
        className="space-y-5 sm:space-y-6"
        onSubmit={handleSubmit}
      >
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Basic Information
          </h2>

          <div className="mt-5 space-y-5 sm:mt-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Product Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(event) =>
                  handleNameChange(event.target.value)
                }
                className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Product URL Slug
              </label>

              <input
                type="text"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Short Description
              </label>

              <textarea
                value={shortDescription}
                onChange={(event) =>
                  setShortDescription(event.target.value)
                }
                rows={3}
                maxLength={300}
                placeholder="A brief description displayed on product cards..."
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {shortDescription.length}/300 characters
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Full Product Description
              </label>

              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                rows={7}
                placeholder="Describe the product in detail..."
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Category
          </h2>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Product Category
            </label>

            <select
              value={selectedCategoryId}
              onChange={(event) =>
                setSelectedCategoryId(event.target.value)
              }
              className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
            >
              <option value="">No category</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        <ProductImageUploader
          images={productImages}
          onChange={setProductImages}
        />

        <ProductOptionsEditor
          options={productOptions}
          onChange={setProductOptions}
        />

        <ProductVariantsEditor
          options={productOptions}
          variants={productVariants}
          onChange={setProductVariants}
        />

        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Publishing
          </h2>

          <label className="mt-5 flex items-start gap-3">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) =>
                setIsActive(event.target.checked)
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#5a0f2a]"
            />

            <span className="text-sm leading-5 text-gray-700">
              Publish product (make it active)
            </span>
          </label>
        </section>

        {submissionError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {submissionError}
          </div>
        )}

        {submissionSuccess && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            {submissionSuccess}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={`/admin/products/${productId}`}
            className="w-full rounded-lg border border-gray-300 px-5 py-3 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#451020] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? "Updating Product..." : "Update Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
