import { queryOptions } from "@tanstack/react-query";
import { getAdminBanners } from "./banners.functions";

export const adminBannersQueryOptions = () =>
  queryOptions({
    queryKey: ["admin-banners"],
    queryFn: () => getAdminBanners(),
    staleTime: 0,
  });
