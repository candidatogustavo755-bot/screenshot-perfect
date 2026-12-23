import { describe, expect, it } from "vitest";
import { organizeBanners } from "@/lib/banners.shared";

const banners = [
  { id: "b", placement: "bottom", position: 2 },
  { id: "a", placement: "top", position: 3 },
  { id: "c", placement: "top", position: 1 },
  { id: "d", placement: "other", position: 0 },
];

describe("organizeBanners", () => {
  it("separa as posições e ordena cada grupo pelo número definido", () => {
    const result = organizeBanners(banners);
    expect(result.top.map((banner) => banner.id)).toEqual(["c", "a"]);
    expect(result.bottom.map((banner) => banner.id)).toEqual(["b"]);
  });

  it("não altera a lista recebida", () => {
    const original = [...banners];
    organizeBanners(banners);
    expect(banners).toEqual(original);
  });
});
