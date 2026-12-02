
import Link from "next/link";
import { adminApiFetch } from "@/lib/admin-api";

type Banner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  mobile_image_url: string | null;
  button_text: string | null;
  button_link: string | null;
  section: string;
  sort_order: number;
  is_active: boolean;
};

function BannerCard({
  banner,
  label,
}: {
  banner: Banner;
  label: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-4">
        {banner.image_url?.trim() ? (
          <img
            src={banner.image_url}
            alt={banner.title || label}
            className="h-20 w-28 shrink-0 rounded-lg border border-gray-200 object-cover"
          />
        ) : (
          <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border bg-gray-100 text-xs text-gray-400">
            No image
          </div>
        )}

        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8b5368]">
            {label}
          </p>

          <h3 className="mt-1 font-semibold text-gray-900">
            {banner.title || "Untitled banner"}
          </h3>

          {banner.subtitle && (
            <p className="mt-1 line-clamp-2 text-sm text-gray-500">
              {banner.subtitle}
            </p>
          )}

          <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
            <span>Position: {banner.sort_order + 1}</span>
            {banner.button_text && (
              <span>Button: {banner.button_text}</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            banner.is_active
              ? "bg-green-50 text-green-700"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {banner.is_active ? "Active" : "Inactive"}
        </span>

        <Link
          href={`/admin/banners/${banner.id}`}
          className="rounded-lg bg-[#4B2E1E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#65432e]"
        >
          Edit banner
        </Link>
      </div>
    </div>
  );
}

export default async function AdminBannersPage() {
  let banners: Banner[] = [];
  let errorMessage = "";

  try {
    const response = await adminApiFetch("/api/v1/admin/banners");

    if (!response.ok) {
      throw new Error(
        `Unable to load banners. Server returned ${response.status}.`
      );
    }

    banners = await response.json();
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading banners.";
  }

  const campaignBanners = banners
    .filter((banner) => banner.section === "campaign")
    .sort((a, b) => a.sort_order - b.sort_order);

  const collectionBanners = banners
    .filter((banner) => banner.section === "product_section")
    .sort((a, b) => a.sort_order - b.sort_order);

  const otherBanners = banners
    .filter(
      (banner) =>
        banner.section !== "campaign" &&
        banner.section !== "product_section"
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  const activeBanners = banners.filter(
    (banner) => banner.is_active
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#8b5368]">
            HOMEPAGE MANAGEMENT
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Banners
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage homepage banners, images, text and display settings.
          </p>
        </div>

        <Link
          href="/admin/banners/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#4B2E1E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#65432e]"
        >
          + Add banner
        </Link>
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="font-medium text-red-600">
            Could not load banners
          </p>
          <p className="mt-2 text-sm text-gray-500">
            {errorMessage}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Total banners</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {banners.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Active banners</p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {activeBanners}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Inactive banners</p>
              <p className="mt-2 text-3xl font-bold text-gray-700">
                {banners.length - activeBanners}
              </p>
            </div>
          </div>

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Campaign banners
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Homepage promotional campaign banners.
              </p>
            </div>

            {campaignBanners.length ? (
              campaignBanners.map((banner, index) => (
                <BannerCard
                  key={banner.id}
                  banner={banner}
                  label={`Campaign ${index + 1}`}
                />
              ))
            ) : (
              <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                No campaign banners found.
              </p>
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Collection banners
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Banner settings for the homepage collection section.
              </p>
            </div>

            {collectionBanners.length ? (
              collectionBanners.map((banner) => (
                <BannerCard
                  key={banner.id}
                  banner={banner}
                  label="Our Collection"
                />
              ))
            ) : (
              <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                No collection banners found.
              </p>
            )}
          </section>

          {otherBanners.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">
                Other banners
              </h2>

              {otherBanners.map((banner) => (
                <BannerCard
                  key={banner.id}
                  banner={banner}
                  label={banner.section}
                />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

