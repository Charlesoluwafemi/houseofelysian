
import Header from "../components/Header";
import HeroCarousel from "../components/HeroCarousel";
import ProductGrid from "../components/ProductGrid";
import CampaignSection from "../components/CampaignSection";
import WigRevampSection from "../components/WigRevampSection";
import Footer from "../components/Footer";
import NewsletterSignup from "../components/NewsletterSignup";

export const dynamic = "force-dynamic";

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  orders_count: number;
  short_description: string | null;
  description: string | null;
  images: {
    id: string;
    image_url: string;
    alt_text: string | null;
    is_primary: boolean;
    sort_order: number;
  }[];
  variants: {
    id: string;
    price: number | string;
    compare_at_price: number | string | null;
    stock_quantity: number;
    is_active: boolean;
  }[];
};

type ApiBanner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  mobile_image_url: string | null;
  button_text: string | null;
  button_link: string | null;
  section: string;
  sort_order: number;
  products?: ApiProduct[];
};

async function getBanners(
  section: "hero" | "campaign" | "product_section"
): Promise<ApiBanner[]> {
  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    console.error("API_BASE_URL is not configured.");
    return [];
  }

  try {
    const response = await fetch(
      `${apiBaseUrl.replace(/\/+$/, "")}/api/v1/banners?section=${section}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error(`Unable to fetch ${section} banners:`, response.status);
      return [];
    }

    const data = await response.json();

    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error fetching ${section} banners:`, error);
    return [];
  }
}

function formatProduct(product: ApiProduct) {
  const primaryImage =
    product.images.find((image) => image.is_primary) ??
    [...product.images].sort(
      (a, b) => a.sort_order - b.sort_order
    )[0];

  const activeVariants = product.variants.filter(
    (item) => item.is_active
  );

  const inStockVariants = activeVariants.filter(
    (item) => item.stock_quantity > 0
  );

  const variant = inStockVariants[0] ?? activeVariants[0];

  const stockQuantity = inStockVariants.reduce(
    (total, item) => total + item.stock_quantity,
    0
  );

  if (!primaryImage || !variant) return null;

  const price = Number(variant.price);

  const compareAtPrice =
    variant.compare_at_price !== null
      ? Number(variant.compare_at_price)
      : undefined;

  return {
    id: product.id,
    slug: product.slug,
    ordersCount: product.orders_count,
    title: product.name,
    shortDescription: product.short_description ?? "",
    inStock: stockQuantity > 0,
    stockQuantity,
    imageUrl: primaryImage.image_url,
    price,
    oldPrice: compareAtPrice,
    rating: 0,
    reviews: 0,
    isSale:
      compareAtPrice !== undefined &&
      compareAtPrice > price,
  };
}

export default async function Home() {
  const [
    heroApiBanners,
    campaignApiBanners,
    productSectionBanners,
  ] = await Promise.all([
    getBanners("hero"),
    getBanners("campaign"),
    getBanners("product_section"),
  ]);

  // ==========================================
  // HOUSE OF ELYSIAN HERO BANNERS
  // ==========================================

  const heroBanners = [...heroApiBanners]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((banner) => ({
      id: banner.id,
      title: banner.title ?? undefined,
      subtitle: banner.subtitle ?? undefined,
      ctaText: banner.button_text ?? "",
      ctaLink: banner.button_link ?? "/collections/all",
      imageUrl: banner.image_url,
      mobileImageUrl: banner.mobile_image_url ?? undefined,
    }));

  // ==========================================
  // OUR COLLECTION
  // Uses the products manually assigned to the
  // first product_section banner in the admin.
  // New product uploads do not change this selection.
  // ==========================================

  const sortedProductSectionBanners = [...productSectionBanners].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const ourCollectionBanner = sortedProductSectionBanners[0];

  const featuredProducts = (ourCollectionBanner?.products ?? [])
    .map(formatProduct)
    .filter(
      (product): product is NonNullable<typeof product> =>
        product !== null
    )
    .slice(0, 4);

  // ==========================================
  // ADMIN-CREATED CAMPAIGNS
  // Each campaign uses its own assigned products.
  // ==========================================

  const sortedCampaignBanners = [...campaignApiBanners].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const campaigns = sortedCampaignBanners.map((banner) => {
    const products = (banner.products ?? [])
      .map(formatProduct)
      .filter(
        (product): product is NonNullable<typeof product> =>
          product !== null
      );

    return {
      id: banner.id,
      title: banner.title ?? "",
      bannerImage: banner.image_url,
      bannerLink: banner.button_link ?? "/collections/all",
      products,
      sortOrder: banner.sort_order,
    };
  });

  // ==========================================
  // ADDITIONAL PRODUCT SECTIONS
  // The first product_section banner is reserved
  // for OUR COLLECTION, so do not render it twice.
  // Any additional product_section banners remain
  // available as separate homepage sections.
  // ==========================================

  const additionalProductSectionBanners =
    sortedProductSectionBanners.slice(1);

  const dynamicProductSections = additionalProductSectionBanners.map(
    (banner) => {
      const products = (banner.products ?? [])
        .map(formatProduct)
        .filter(
          (product): product is NonNullable<typeof product> =>
            product !== null
        );

      return {
        id: banner.id,
        title: banner.title ?? "",
        bannerImage: banner.image_url,
        bannerLink: banner.button_link ?? "/collections/all",
        products,
        sortOrder: banner.sort_order,
      };
    }
  );

  // ==========================================
  // COMBINE HOMEPAGE SECTIONS
  // ==========================================

  const homepageSections = [
    ...campaigns,
    ...dynamicProductSections,
  ].sort((a, b) => a.sortOrder - b.sortOrder);

  // ==========================================
  // HOUSE OF ELYSIAN HOMEPAGE
  // ==========================================

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#4B2E1E] text-[#FFF8EF]">
      <Header />

      <HeroCarousel banners={heroBanners} />

      <ProductGrid
        title="OUR COLLECTION"
        products={featuredProducts}
      />

      <WigRevampSection />

      {homepageSections.map((section, index) => (
        <CampaignSection
          key={`${section.id}-${index}`}
          campaign={{
            id: section.id,
            title: section.title,
            bannerImage: section.bannerImage,
            bannerLink: section.bannerLink,
            products: section.products,
          }}
        />
      ))}

      

      <Footer />
    </main>
  );
}

