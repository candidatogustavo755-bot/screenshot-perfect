import type { Advertisement } from "./editorial.types";

export type BannerPlacement = "top" | "bottom";

export function organizeBanners<T extends Pick<Advertisement, "id" | "placement" | "position">>(banners: T[]) {
  const ordered = [...banners].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  return {
    top: ordered.filter((banner) => banner.placement === "top"),
    bottom: ordered.filter((banner) => banner.placement === "bottom"),
  };
}
