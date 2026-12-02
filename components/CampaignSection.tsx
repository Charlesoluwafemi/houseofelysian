
import type { Campaign } from "../lib/sanity";
import ProductGrid from "./ProductGrid";

type CampaignWithMobileImage = Campaign & {
  mobileBannerImage?: string;
};

export default function CampaignSection({
  campaign,
}: {
  campaign: CampaignWithMobileImage;
}) {
  return (
    <section className="w-full bg-[#4B2E1E]">
      <a
        href={campaign.bannerLink}
        className="block w-full overflow-hidden"
        aria-label={campaign.title}
      >
        <picture>
          {campaign.mobileBannerImage && (
            <source
              media="(max-width: 767px)"
              srcSet={campaign.mobileBannerImage}
            />
          )}

          <img
            src={campaign.bannerImage}
            alt={campaign.title}
            loading="lazy"
            className="block h-auto w-full"
          />
        </picture>
      </a>

      {campaign.title && (
        <div className="bg-[#4B2E1E] px-4 py-5 text-center">
          <h2
            className="
              text-lg sm:text-xl md:text-2xl
              font-semibold
              tracking-[0.12em]
              text-[#D6B477]
            "
          >
            {campaign.title}
          </h2>

          <div className="mx-auto mt-3 h-1 w-12 rounded-full bg-[#D6B477]" />
        </div>
      )}

      <ProductGrid products={campaign.products} />
    </section>
  );
}
