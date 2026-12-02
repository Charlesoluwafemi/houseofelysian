
"use client";

import { useEffect, useState } from "react";
import ProductImageUploader, {
  type SelectedProductImage,
} from "./ProductImageUploader";

import ProductOptionsEditor, {
  type ProductOptionDraft,
} from "./ProductOptionsEditor";

import ProductVariantsEditor, {
  type ProductVariantDraft,
} from "./ProductVariantsEditor";

import { uploadProductImages } from "./upload-product-images";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

type BannerProduct = {
  id: string;
};

type Banner = {
  id: string;
  title: string;
  section: string;
  is_active: boolean;
  products: BannerProduct[];
};

const categoryFieldClass =
  "w-full min-w-0 rounded-lg border border-[#C8B3D8] !bg-[#E9DDF2] px-4 py-3 text-base !text-[#2D1B35] placeholder:!text-[#76647F] outline-none focus:border-[#9B7BC1] focus:ring-2 focus:ring-[#9B7BC1]/30 sm:text-sm";

export default function NewProductPage() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] =
    useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [banners, setBanners] = useState<Banner[]>([]);
  const [selectedBannerIds, setSelectedBannerIds] = useState<string[]>([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [bannerError, setBannerError] = useState("");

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
    async function loadCategories() {
      try {
        setCategoriesLoading(true);
        setCategoryError("");

        const response = await fetch(
          "/api/admin/categories?is_active=true"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load categories."
          );
        }

        if (!Array.isArray(data)) {
          throw new Error("Invalid categories response.");
        }

        // Load every active category.
        // Do not restrict categories to the old wig-store categories.
        const activeCategories = data.filter(
          (category: Category) => category.is_active
        );

        setCategories(
          activeCategories.sort((a: Category, b: Category) =>
            a.name.localeCompare(b.name)
          )
        );
      } catch (error) {
        setCategoryError(
          error instanceof Error
            ? error.message
            : "Unable to load categories."
        );
      } finally {
        setCategoriesLoading(false);
      }
    }

    loadCategories();
  }, []);

useEffect(() => {
  async function loadBanners() {
    try {
      setBannersLoading(true);
      setBannerError("");

      const response = await fetch("/api/admin/banners");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load homepage sections.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid homepage sections response.");
      }

      setBanners(
        data.filter(
          (banner: Banner) =>
            banner.section === "campaign" ||
            banner.section === "product_section"
        )
      );
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : "Unable to load homepage sections."
      );
    } finally {
      setBannersLoading(false);
    }
  }

  loadBanners();
}, []);

  async function handleCreateCategory() {
    if (!newCategoryName.trim()) {
      setCategoryError("Enter a category name.");
      return;
    }

    try {
      setCreatingCategory(true);
      setCategoryError("");

      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          description: newCategoryDescription.trim() || null,
          is_active: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to create category."
        );
      }

      const createdCategory = data as Category;

      setCategories((current) =>
        [...current, createdCategory].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );

      setSelectedCategoryId(createdCategory.id);
      setNewCategoryName("");
      setNewCategoryDescription("");
      setShowNewCategory(false);
    } catch (error) {
      setCategoryError(
        error instanceof Error
          ? error.message
          : "Unable to create category."
      );
    } finally {
      setCreatingCategory(false);
    }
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

    if (shortDescription.trim().length > 300) {
      setSubmissionError(
        "Short description cannot exceed 300 characters."
      );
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

    const imageOptionCount = normalizedOptions.filter(
      (option) => option.is_image_option
    ).length;

    if (imageOptionCount > 1) {
      setSubmissionError(
        "Only one product option can control the product gallery."
      );
      return;
    }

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

      const uploadedImages = await uploadProductImages(productImages);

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

      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        category_id: selectedCategoryId || null,
        is_active: isActive,
        banner_ids: selectedBannerIds,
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
            : "Unable to create product. Please check your information."
        );
      }

      setSubmissionSuccess(
        `${data.name || name} was created successfully.`
      );
    } catch (error) {
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "Unable to create product."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <p className="text-sm font-medium text-[#D6B477]">
          PRODUCT MANAGEMENT
        </p>

        <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
          Add Product
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Create a new product for your House Of Elysian store.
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
                placeholder="e.g. Elegant Tailored Two-Piece Set"
                className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900 outline-none focus:border-[#D6B477] focus:ring-1 focus:ring-[#D6B477] sm:text-sm"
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
                placeholder="elegant-tailored-two-piece-set"
                className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900 outline-none focus:border-[#D6B477] focus:ring-1 focus:ring-[#D6B477] sm:text-sm"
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
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900 outline-none focus:border-[#D6B477] focus:ring-1 focus:ring-[#D6B477] sm:text-sm"
              />

              <p className="mt-2 text-xs text-gray-500">
                Maximum 300 characters. Displayed beneath the product title on the homepage.
                {" "}{shortDescription.length}/300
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
                className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900 outline-none focus:border-[#D6B477] focus:ring-1 focus:ring-[#D6B477] sm:text-sm"
              />

              <p className="mt-2 text-xs text-gray-500">
                Displayed on the individual product page.
              </p>
            </div>
          </div>
        </section>

        {/* Category */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Category
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Choose the category this product belongs to.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewCategory((current) => !current);
                setCategoryError("");
              }}
              className="w-full rounded-lg border border-[#D6B477] px-4 py-3 text-sm font-medium text-[#4B2E1E] transition hover:bg-[#D6B477] sm:w-auto sm:py-2"
            >
              {showNewCategory ? "Cancel" : "+ Add Category"}
            </button>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Product Category
            </label>

            <select
              value={selectedCategoryId}
              onChange={(event) =>
                setSelectedCategoryId(event.target.value)
              }
              disabled={categoriesLoading}
              className={`${categoryFieldClass} disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <option value="" className="bg-[#E9DDF2] text-[#2D1B35]">
                {categoriesLoading
                  ? "Loading categories..."
                  : categories.length === 0
                    ? "No categories available"
                    : "Select a category"}
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                  className="bg-[#E9DDF2] text-[#2D1B35]"
                >
                  {category.name}
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              Category is optional. You can assign one now or leave it empty.
            </p>
          </div>

          {showNewCategory && (
            <div className="mt-6 rounded-lg border border-[#D6B477] bg-[#FFF8EF] p-4 sm:p-5">
              <h3 className="font-semibold text-gray-900">
                Create a New Category
              </h3>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Category Name
                  </label>

                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(event) =>
                      setNewCategoryName(event.target.value)
                    }
                    placeholder="e.g. Bespoke Dresses"
                    className={categoryFieldClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Description (Optional)
                  </label>

                  <textarea
                    value={newCategoryDescription}
                    onChange={(event) =>
                      setNewCategoryDescription(event.target.value)
                    }
                    rows={3}
                    placeholder="Describe this category..."
                    className={`${categoryFieldClass} resize-y`}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCreateCategory}
                  disabled={creatingCategory}
                  className="w-full rounded-lg bg-[#D6B477] px-5 py-3 text-sm font-medium text-[#4B2E1E] transition hover:bg-[#0B3D2E] hover:text-[#D6B477] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {creatingCategory
                    ? "Creating..."
                    : "Create Category"}
                </button>
              </div>
            </div>
          )}

          {categoryError && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm leading-5 text-red-700">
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

        {/* Homepage Placement */}
<section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
  <h2 className="text-lg font-semibold text-gray-900">
    Homepage Placement
  </h2>

  <p className="mt-1 text-sm text-gray-500">
    Choose the homepage sections where this product should appear.
    Each section can contain a maximum of four products.
  </p>

  {bannersLoading ? (
    <p className="mt-4 text-sm text-gray-500">
      Loading homepage sections...
    </p>
  ) : bannerError ? (
    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
      {bannerError}
    </p>
  ) : banners.length === 0 ? (
    <p className="mt-4 text-sm text-gray-500">
      No campaign or product sections have been created yet.
    </p>
  ) : (
    <div className="mt-5 space-y-3">
      {banners.map((banner) => {
        const assignedCount = banner.products?.length ?? 0;
        const isSelected = selectedBannerIds.includes(banner.id);
        const isFull = assignedCount >= 4;

        return (
          <label
            key={banner.id}
            className={`flex items-start gap-3 rounded-lg border p-4 ${
              isSelected
                ? "border-[#D6B477] bg-[#FFF8EF]"
                : "border-gray-200"
            } ${
              isFull && !isSelected
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer"
            }`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              disabled={
                !isActive || (isFull && !isSelected)
              }
              onChange={(event) => {
                setSelectedBannerIds((current) =>
                  event.target.checked
                    ? [...current, banner.id]
                    : current.filter((id) => id !== banner.id)
                );
              }}
              className="mt-1 h-4 w-4 shrink-0 accent-[#D6B477]"
            />

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-gray-900">
                {banner.section === "product_section"
                  ? "OUR COLLECTION"
                  : banner.title}
              </span>

              <span className="mt-1 block text-xs text-gray-500">
                {assignedCount}/4 products assigned
                {isFull && !isSelected
                  ? " — Section is full"
                  : ""}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  )}

  {!isActive && (
    <p className="mt-3 text-xs text-amber-700">
      Publish this product before assigning it to homepage sections.
    </p>
  )}
</section>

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
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#D6B477]"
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
            className="w-full rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#D6B477] px-5 py-3 text-sm font-medium text-[#4B2E1E] transition hover:bg-[#0B3D2E] hover:text-[#D6B477] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? "Saving Product..." : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
