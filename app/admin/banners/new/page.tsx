
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import BannerImageUploader, {
  type SelectedBannerImage,
} from "../BannerImageUploader";

import { uploadBannerImages } from "../upload-banner-images";

type BannerSection =
  | "hero"
  | "campaign"
  | "announcement"
  | "other"
  | "product_section";

type Product = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  images: {
    id: string;
    image_url: string;
    is_primary: boolean;
    sort_order: number;
  }[];
  variants: {
    id: string;
    price: number;
    is_active: boolean;
  }[];
};

type ExistingBanner = {
  sort_order: number;
};

const ASSIGNABLE_SECTIONS: BannerSection[] = [
  "campaign",
  "product_section",
];

export default function NewBannerPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [buttonText, setButtonText] = useState("");
  const [buttonLink, setButtonLink] = useState("");

  const [section, setSection] = useState<BannerSection>("hero");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [desktopImage, setDesktopImage] =
    useState<SelectedBannerImage | null>(null);

  const [mobileImage, setMobileImage] =
    useState<SelectedBannerImage | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productError, setProductError] = useState("");

  const [saving, setSaving] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSuccess, setSubmissionSuccess] = useState("");

  const supportsProducts = ASSIGNABLE_SECTIONS.includes(section);

  // Set the next display order after existing banners.
  useEffect(() => {
    async function loadNextDisplayOrder() {
      try {
        const response = await fetch("/api/admin/banners");

        if (!response.ok) return;

        const banners: ExistingBanner[] = await response.json();

        if (Array.isArray(banners) && banners.length > 0) {
          const highestOrder = Math.max(
            ...banners.map((banner) => banner.sort_order ?? 0)
          );

          setSortOrder(highestOrder + 1);
        }
      } catch (error) {
        console.error("Unable to load banner display order:", error);
      }
    }

    loadNextDisplayOrder();
  }, []);

  // Load active products for campaigns and OUR COLLECTION.
  useEffect(() => {
    if (!supportsProducts) {
      setProducts([]);
      setProductError("");
      return;
    }

    let cancelled = false;

    async function loadProducts() {
      try {
        setLoadingProducts(true);
        setProductError("");

        const response = await fetch(
          "/api/admin/products?skip=0&limit=100&is_active=true"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            typeof data.detail === "string"
              ? data.detail
              : "Unable to load products."
          );
        }

        if (!cancelled) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setProductError(
            error instanceof Error
              ? error.message
              : "Unable to load products."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProducts(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [supportsProducts]);

  function toggleProduct(productId: string) {
    setSelectedProductIds((current) => {
      if (current.includes(productId)) {
        return current.filter((id) => id !== productId);
      }

      // OUR COLLECTION must contain exactly four products.
      if (
        section === "product_section" &&
        current.length >= 4
      ) {
        return current;
      }

      // Campaigns can contain any number of products.
      return [...current, productId];
    });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSubmissionError("");
    setSubmissionSuccess("");

    if (!desktopImage) {
      setSubmissionError("Please upload a desktop banner image.");
      return;
    }

    if (buttonText.trim() && !buttonLink.trim()) {
      setSubmissionError("Enter a button link or remove the button text.");
      return;
    }

    if (
      section === "product_section" &&
      selectedProductIds.length !== 4
    ) {
      setSubmissionError(
        "Please select exactly four products for OUR COLLECTION."
      );
      return;
    }

    try {
      setSaving(true);

      // 1. Upload desktop and mobile images.
      const uploadedImages = await uploadBannerImages(
        desktopImage,
        mobileImage
      );

      // 2. Build the banner payload.
      const payload = {
        title: title.trim() || null,
        subtitle: subtitle.trim() || null,
        button_text: buttonText.trim() || null,
        button_link: buttonLink.trim() || null,
        section,
        sort_order: sortOrder,
        is_active: isActive,
        product_ids: supportsProducts ? selectedProductIds : [],
        ...uploadedImages,
      };

      // 3. Save banner through the Next.js API proxy.
      const response = await fetch("/api/admin/banners", {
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
            : "Unable to create banner."
        );
      }

      setSubmissionSuccess("Banner created successfully.");

      // 4. Return to banner management.
      router.push("/admin/banners");
      router.refresh();
    } catch (error) {
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "Unable to create banner."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <p className="text-sm font-medium text-[#D6B477]">
          HOMEPAGE MANAGEMENT
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#4B2E1E] sm:text-3xl">
          Add New Banner
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Create and manage promotional content for your homepage.
        </p>
      </div>

      {/* Banner Content */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-[#4B2E1E]">
          Banner Content
        </h2>

        <div className="mt-5 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Banner Title
            </label>

            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              placeholder="e.g. Discover Your Perfect Style"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#D6B477]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Subtitle
            </label>

            <textarea
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              rows={3}
              placeholder="Add a short promotional message..."
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#D6B477]"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Button Text
              </label>

              <input
                type="text"
                value={buttonText}
                onChange={(event) => setButtonText(event.target.value)}
                maxLength={100}
                placeholder="e.g. Shop Now"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#D6B477]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Button Link
              </label>

              <input
                type="text"
                value={buttonLink}
                onChange={(event) => setButtonLink(event.target.value)}
                maxLength={500}
                placeholder="/collections/all"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#D6B477]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Banner Images */}
      <BannerImageUploader
        desktopImage={desktopImage}
        mobileImage={mobileImage}
        onDesktopChange={setDesktopImage}
        onMobileChange={setMobileImage}
        disabled={saving}
      />

      {/* Organization */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-[#4B2E1E]">
          Banner Organization
        </h2>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Homepage Section
            </label>

            <select
              value={section}
              onChange={(event) => {
                setSection(event.target.value as BannerSection);
                setSelectedProductIds([]);
                setProductError("");
                setProducts([]);
              }}
              className="w-full rounded-lg border border-[#D6B477] bg-[#4B2E1E] px-4 py-3 text-sm text-white outline-none focus:ring-2 focus:ring-[#D6B477]"
            >
              <option value="hero">Hero Banners</option>
              <option value="campaign">Campaign Banners</option>
              <option value="announcement">Announcements</option>
              <option value="other">Other</option>
              <option value="product_section">
                OUR COLLECTION / Product Section (4 products)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Display Order
            </label>

            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(Math.max(0, Number(event.target.value)))
              }
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#D6B477]"
            />

            <p className="mt-2 text-xs text-gray-500">
              Lower numbers appear first. The initial value is set after
              existing banners.
            </p>
          </div>
        </div>
      </section>

      {/* Product Selection */}
      {supportsProducts && (
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#4B2E1E]">
                {section === "product_section"
                  ? "Select OUR COLLECTION Products"
                  : "Select Campaign Products"}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {section === "product_section"
                  ? "Choose exactly four active products to display in OUR COLLECTION."
                  : "Choose the products you want displayed under this campaign banner. There is no fixed product limit."}
              </p>
            </div>

            <p className="text-sm font-semibold text-[#4B2E1E]">
              {section === "product_section"
                ? `${selectedProductIds.length} of 4 selected`
                : `${selectedProductIds.length} selected`}
            </p>
          </div>

          {loadingProducts ? (
            <p className="mt-6 text-sm text-gray-500">
              Loading products...
            </p>
          ) : productError ? (
            <p className="mt-6 text-sm text-red-600">
              {productError}
            </p>
          ) : products.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">
              No active products are available.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => {
                const primaryImage =
                  product.images.find((image) => image.is_primary) ??
                  [...product.images].sort(
                    (a, b) => a.sort_order - b.sort_order
                  )[0];

                const selected = selectedProductIds.includes(product.id);

                const selectionLimitReached =
                  section === "product_section" &&
                  selectedProductIds.length >= 4 &&
                  !selected;

                return (
                  <label
                    key={product.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                      selected
                        ? "border-[#D6B477] bg-[#D6B477]/10"
                        : "border-gray-200 hover:border-[#D6B477]"
                    } ${
                      selectionLimitReached
                        ? "cursor-not-allowed opacity-50"
                        : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={selectionLimitReached || saving}
                      onChange={() => toggleProduct(product.id)}
                      className="h-4 w-4 accent-[#4B2E1E]"
                    />

                    {primaryImage ? (
                      <img
                        src={primaryImage.image_url}
                        alt={product.name}
                        className="h-14 w-14 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                        No image
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {product.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {product.variants.length} variants
                      </p>

                      {selected && (
                        <p className="mt-1 text-xs font-medium text-[#4B2E1E]">
                          Selected · Position{" "}
                          {selectedProductIds.indexOf(product.id) + 1}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Publishing */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-[#4B2E1E]">
          Publishing
        </h2>

        <label className="mt-5 flex items-start gap-3">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#4B2E1E]"
          />

          <span className="text-sm text-gray-700">
            Publish banner (make it active on the storefront)
          </span>
        </label>
      </section>

      {submissionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {submissionError}
        </div>
      )}

      {submissionSuccess && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {submissionSuccess}
        </div>
      )}

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-200 pt-6 sm:flex-row">
        <button
          type="button"
          onClick={() => router.push("/admin/banners")}
          disabled={saving}
          className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#4B2E1E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#63412D] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Uploading and saving..." : "Save banner"}
        </button>
      </div>
    </form>
  );
}
