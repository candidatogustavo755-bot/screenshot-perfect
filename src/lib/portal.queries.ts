import { queryOptions } from "@tanstack/react-query";
import { getHomeData, getLayoutData } from "./portal.functions";

export const layoutQueryOptions = () =>
  queryOptions({
    queryKey: ["portal-layout"],
    queryFn: () => getLayoutData(),
    staleTime: 60_000,
  });

export const homeQueryOptions = () =>
  queryOptions({
    queryKey: ["portal-home"],
    queryFn: () => getHomeData(),
    staleTime: 30_000,
  });
