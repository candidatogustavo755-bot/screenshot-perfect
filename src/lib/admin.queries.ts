import { queryOptions } from "@tanstack/react-query";
import { getAdminWorkspace, getAudienceStats, getMediaLibrary } from "./admin.functions";

export const adminWorkspaceQueryOptions = () => queryOptions({
  queryKey: ["admin-workspace"],
  queryFn: () => getAdminWorkspace(),
  staleTime: 0,
});

export const adminAudienceQueryOptions = () => queryOptions({
  queryKey: ["admin-audience"],
  queryFn: () => getAudienceStats(),
  staleTime: 30_000,
});

export const adminMediaQueryOptions = () => queryOptions({
  queryKey: ["admin-media"],
  queryFn: () => getMediaLibrary(),
  staleTime: 0,
});
