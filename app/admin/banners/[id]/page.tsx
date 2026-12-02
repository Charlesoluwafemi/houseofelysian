
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import BannerImageUploader, {
  type SelectedBannerImage,
} from "../BannerImageUploader";

import { uploadSingleBannerImage } from "../upload-banner-images";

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
    price: number | string;
    is_active: boolean;
  }[];
};

type Banner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  storage_path: string | null;
  mobile_image_url: string | null;
  mobile_storage_path: string | null;
  button_text: string | null;
  button_link: string | null;
  section: BannerSection;
  sort_order: number;
  is_active: boolean;
  products?: Product[];
};

const ASSIGNABLE_SECTIONS: BannerSection[] = [
  "campaign",
  "product_section",
];

const MAX_PRODUCTS = 4;

export default function EditBannerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bannerId = params.id;

  const [banner, setBanner] = useState<Banner | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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

  const [removeExistingMobile, setRemoveExistingMobile] =
    useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productError, setProductError] = useState("");

  const supportsProducts = ASSIGNABLE_SECTIONS.includes(section);

  // Load the banner and its existing product assignments.
  useEffect(() => {
    let cancelled = false;

    async function loadBanner() {
      try {
        const response = await fetch(
          `/api/admin/banners/${encodeURIComponent(bannerId)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load banner.");
        }

        if (cancelled) return;

        const loadedBanner = data as Banner;

        setBanner(loadedBanner);
        setTitle(loadedBanner.title ?? "");
        setSubtitle(loadedBanner.subtitle ?? "");
        setButtonText(loadedBanner.button_text ?? "");
        setButtonLink(loadedBanner.button_link ?? "");
        setSection(loadedBanner.section);
        setSortOrder(loadedBanner.sort_order);
        setIsActive(loadedBanner.is_active);

        setSelectedProductIds(
          (loadedBanner.products ?? []).map((product) => product.id)
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load banner."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBanner();

    return () => {
      cancelled = true;
    };
  }, [bannerId]);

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
          "/api/admin/products?skip=0&limit=100&is_active=true",
          { cache: "no-store" }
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
      } catch (err) {
        if (!cancelled) {
          setProductError(
            err instanceof Error
              ? err.message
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

      if (current.length >= MAX_PRODUCTS) {
        return current;
      }

      return [...current, productId];
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!banner) return;

    if (!banner.image_url && !desktopImage) {
      setError("A desktop banner image is required.");
      return;
    }

    if (buttonText.trim() && !buttonLink.trim()) {
      setError("Please provide a link for the banner button.");
      return;
    }

    if (supportsProducts && isActive && selectedProductIds.length !== MAX_PRODUCTS) {
      setError(
        section === "campaign"
          ? "Please select exactly four products for this campaign."
          : "Please select exactly four products for OUR COLLECTION."
      );
      return;
    }

    if (supportsProducts && selectedProductIds.length > MAX_PRODUCTS) {
      setError("You cannot select more than four products.");
      return;
    }

    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        title: title.trim() || null,
        subtitle: subtitle.trim() || null,
        button_text: buttonText.trim() || null,
        button_link: buttonLink.trim() || null,
        section,
        sort_order: Number(sortOrder),
        is_active: isActive,
        product_ids: supportsProducts ? selectedProductIds : [],
      };

      if (desktopImage) {
        const uploadedDesktop =
          await uploadSingleBannerImage(desktopImage);

        payload.image_url = uploadedDesktop.image_url;
        payload.storage_path = uploadedDesktop.storage_path;
      }

      if (mobileImage) {
        const uploadedMobile =
          await uploadSingleBannerImage(mobileImage);

        payload.mobile_image_url = uploadedMobile.image_url;
        payload.mobile_storage_path = uploadedMobile.storage_path;
      } else if (removeExistingMobile) {
        payload.mobile_image_url = null;
        payload.mobile_storage_path = null;
      }

      const response = await fetch(
        `/api/admin/banners/${encodeURIComponent(bannerId)}`,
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
        throw new Error(data.detail || "Unable to update banner.");
      }

      router.push("/admin/banners");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update banner."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-sm text-gray-600">
        Loading banner...
      </div>
    );
  }

  if (!banner) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">
          {error || "Banner not found."}
        </p>

        <button
          type="button"
          onClick={() => router.push("/admin/banners")}
          className="mt-4 rounded-lg border px-4 py-2 text-sm font-semibold"
        >
          Back to banners
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/banners")}
          className="mb-3 text-sm font-medium text-gray-600 hover:text-[#4B2E1E]"
        >
          ← Back to banners
        </button>

        <p className="text-sm font-medium text-[#D6B477]">
          HOMEPAGE MANAGEMENT
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#4B2E1E]">
          Edit Banner
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Update banner content, images, product selection, visibility and display order.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <BannerImageUploader
          desktopImage={desktopImage}
          mobileImage={mobileImage}
          existingDesktopUrl={banner.image_url}
          existingMobileUrl={
            removeExistingMobile ? null : banner.mobile_image_url
          }
          onDesktopChange={setDesktopImage}
          onMobileChange={(image) => {
            setMobileImage(image);
            if (image) setRemoveExistingMobile(false);
          }}
          onRemoveExistingMobile={() => setRemoveExistingMobile(true)}
          disabled={saving}
        />

        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-[#4B2E1E]">
            Banner Content
          </h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Title
            </label>

            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D6B477]"
              placeholder="Banner title"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Subtitle
            </label>

            <textarea
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D6B477]"
              placeholder="Optional subtitle"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Button Text
              </label>

              <input
                value={buttonText}
                onChange={(event) => setButtonText(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D6B477]"
                placeholder="Shop Now"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Button Link
              </label>

              <input
                value={buttonLink}
                onChange={(event) => setButtonLink(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D6B477]"
                placeholder="/collections/all"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-[#4B2E1E]">
            Publishing Settings
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Section
              </label>

              <select
                value={section}
                onChange={(event) => {
                  setSection(event.target.value as BannerSection);
                  setProductError("");
                }}
                className="w-full rounded-lg border border-[#D6B477] bg-[#4B2E1E] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-[#D6B477]"
              >
                <option value="hero">Hero</option>
                <option value="campaign">Campaign</option>
                <option value="announcement">Announcement</option>
                <option value="other">Other</option>
                <option value="product_section">
                  OUR COLLECTION / Product Section (4 products)
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Display Order
              </label>

              <input
                type="number"
                min="0"
                value={sortOrder}
                onChange={(event) => setSortOrder(Number(event.target.value))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D6B477]"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 accent-[#4B2E1E]"
            />

            Publish banner (make it active on the storefront)
          </label>
        </section>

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
                    ? "Choose up to four active products for OUR COLLECTION. Published sections require exactly four."
                    : "Choose up to four active products to display below this campaign. Each campaign has its own independent product selection."}
                </p>
              </div>

              <p className="text-sm font-semibold text-[#4B2E1E]">
                {selectedProductIds.length} of 4 selected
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
                    selectedProductIds.length >= MAX_PRODUCTS && !selected;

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

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#4B2E1E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#63412D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => router.push("/admin/banners")}
            className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
