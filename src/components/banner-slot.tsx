import type { Advertisement } from "@/lib/editorial.types";
import type { BannerPlacement } from "@/lib/banners.shared";

export function BannerSlot({ banners, placement }: { banners: Advertisement[]; placement: BannerPlacement }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Publicidade" className={placement === "top" ? "my-7 space-y-4" : "mt-10 space-y-4"}>
      {banners.map((banner, index) => {
        const image = (
          <img
            src={banner.image_url}
            alt={banner.name || "Publicidade"}
            width={1200}
            height={300}
            loading={placement === "top" && index === 0 ? "eager" : "lazy"}
            fetchPriority={placement === "top" && index === 0 ? "high" : "auto"}
            className="h-auto w-full"
          />
        );
        return (
          <div key={banner.id}>
            {banner.target_url ? (
              <a href={banner.target_url} target="_blank" rel="sponsored noreferrer" className="block">
                {image}
              </a>
            ) : image}
          </div>
        );
      })}
    </section>
  );
}
