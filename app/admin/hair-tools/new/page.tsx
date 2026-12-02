
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import ProductImageUploader, {
  type SelectedProductImage,
} from "../../products/new/ProductImageUploader";

import ProductOptionsEditor, {
  type ProductOptionDraft,
} from "../../products/new/ProductOptionsEditor";

import ProductVariantsEditor, {
  type ProductVariantDraft,
} from "../../products/new/ProductVariantsEditor";

import { uploadProductImages } from "../../products/new/upload-product-images";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

export default function NewHairToolPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");

  const [productImages, setProductImages] = useState<
    SelectedProductImage[]
  >([]);

  const [productOptions, setProductOptions] = useState<
    ProductOptionDraft[]
  >([]);

  const [productVariants, setProductVariants] = useState<
    ProductVariantDraft[]
  >([]);

  const [saving, setSaving] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSuccess, setSubmissionSuccess] = useState("");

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

  useEffect(() => {
    async function loadHairToolsCategory() {
      try {
        setCategoriesLoading(true);
        setCategoryError("");

        const response = await fetch(
          "/api/admin/categories?is_active=true"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load the Hair Tools category."
          );
        }

        if (!Array.isArray(data)) {
          throw new Error("Invalid category response from the server.");
        }

        const hairToolsCategory = data.find(
          (category: Category) =>
            category.slug === "hair-tools" && category.is_active
        );

        if (!hairToolsCategory) {
          throw new Error(
            "The Hair Tools category could not be found or is inactive. Please check your category settings."
          );
        }

        setSelectedCategoryId(hairToolsCategory.id);
      } catch (error) {
        setCategoryError(
          error instanceof Error
            ? error.message
            : "Unable to load the Hair Tools category."
        );
      } finally {
        setCategoriesLoading(false);
      }
    }

    loadHairToolsCategory();
  }, []);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSubmissionError("");
    setSubmissionSuccess("");

    // 1. Ensure the Hair Tools category is available.
    if (categoriesLoading) {
      setSubmissionError(
        "Please wait while the Hair Tools category loads."
      );
      return;
    }

    if (!selectedCategoryId) {
      setSubmissionError(
        categoryError ||
          "The Hair Tools category could not be loaded. Please refresh and try again."
      );
      return;
    }

    // 2. Validate basic information.
    if (!name.trim()) {
      setSubmissionError("Product name is required.");
      return;
    }

    if (!slug.trim()) {
      setSubmissionError("Product URL slug is required.");
      return;
    }

    if (shortDescription.trim().length > 300) {
      setSubmissionError(
        "Short description cannot exceed 300 characters."
      );
      return;
    }

    // 3. Validate product options.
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

    const imageOptionCount = normalizedOptions.filter(
      (option) => option.is_image_option
    ).length;

    if (imageOptionCount > 1) {
      setSubmissionError(
        "Only one product option can control the product gallery."
      );
      return;
    }

    // 4. Validate variants.
    if (productVariants.length === 0) {
      setSubmissionError(
        "Generate at least one product variant before saving."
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

    // 5. Prevent duplicate SKUs.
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

      // 6. Upload general product images.
      const uploadedImages = await uploadProductImages(productImages);

      // 7. Upload images belonging to each gallery option value.
      const uploadedOptions = await Promise.all(
        productOptions.map(async (option) => ({
          name: option.name.trim(),
          is_image_option: option.isImageOption,
          values: await Promise.all(
            option.values.map(async (item) => ({
              value: item.value.trim(),
              images: option.isImageOption
                ? await uploadProductImages(item.images)
                : [],
            }))
          ),
        }))
      );

      // 8. Build the backend payload.
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,

        // Always assign products created here to Hair Tools.
        category_id: selectedCategoryId,

        is_active: isActive,
        images: uploadedImages,
        options: uploadedOptions,

        variants: productVariants.map((variant) => ({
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

      // 9. Send the request to FastAPI.
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to create hair tool. Please check your information."
        );
      }

      setSubmissionSuccess(
        `${data.name || name} was created successfully.`
      );
    } catch (error) {
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "Unable to create hair tool."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <p className="text-sm font-medium text-[#5a0f2a]">
          HAIR TOOLS MANAGEMENT
        </p>

        <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
          Add Hair Tool
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Create a new hair tool or accessory for your Everything Hair store.
        </p>
      </div>

      <form
        className="space-y-5 sm:space-y-6"
        onSubmit={handleSubmit}
      >
        {/* Basic Information */}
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
                placeholder="e.g. Professional Hair Straightener"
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
                placeholder="professional-hair-straightener"
                className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />

              <p className="mt-2 text-xs leading-5 text-gray-500">
                Automatically generated from the product name. You can edit it.
              </p>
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
                placeholder="A brief product summary..."
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />

              <p className="mt-2 text-xs text-gray-500">
                Maximum 300 characters. {shortDescription.length}/300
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
                placeholder="Describe the hair tool or accessory in detail..."
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] focus:ring-1 focus:ring-[#5a0f2a] sm:text-sm"
              />

              <p className="mt-2 text-xs text-gray-500">
                Displayed on the individual product page.
              </p>
            </div>
          </div>
        </section>

        {/* Fixed Hair Tools Category */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Category
          </h2>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-sm font-medium text-gray-900">
              Hair Tools
            </p>
          </div>

          <p className="mt-2 text-sm text-gray-500">
            Products created here are automatically assigned to the Hair Tools category.
          </p>

          {categoriesLoading && (
            <p className="mt-2 text-sm text-gray-500">
              Loading category...
            </p>
          )}

          {categoryError && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {categoryError}
            </p>
          )}
        </section>

        {/* Product Images */}
        <ProductImageUploader
          images={productImages}
          onChange={setProductImages}
        />

        {/* Product Options */}
        <ProductOptionsEditor
          options={productOptions}
          onChange={setProductOptions}
        />

        {/* Product Variants */}
        <ProductVariantsEditor
          options={productOptions}
          variants={productVariants}
          onChange={setProductVariants}
        />

        {/* Publishing */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Publishing
          </h2>

          <label className="mt-5 flex items-start gap-3">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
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

        {/* Form Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => router.push("/admin/hair-tools")}
            className="w-full rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || categoriesLoading || !selectedCategoryId}
            className="w-full rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#451020] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? "Saving Hair Tool..." : "Save Hair Tool"}
          </button>
        </div>
      </form>
    </div>
  );
}
