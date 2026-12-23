import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { resolveMediaUrl } from "./media.server";
import type { Advertisement } from "./editorial.types";

export type AdminBanner = Advertisement & {
  resolved_image_url: string | null;
  category_ids: string[];
};

const bannerInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().max(120),
  image_url: z.string().trim().min(1).max(2000).refine(
    (value) => /^https:\/\//.test(value) || /^storage:\/\/news-media\/.+/.test(value),
    "Informe uma URL HTTPS ou uma imagem enviada ao portal.",
  ),
  target_url: z.string().trim().max(2000).refine(
    (value) => !value || /^https?:\/\//.test(value),
    "O link deve começar com http:// ou https://.",
  ),
  placement: z.enum(["top", "bottom"]),
  active: z.boolean(),
  position: z.number().int().min(0).max(999999),
  category_ids: z.array(z.string().uuid()).min(1).max(100),
});

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("is_admin", { _user_id: userId });
  if (error || !data) throw new Error("Acesso restrito a administradores.");
}

export const getAdminBanners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [adsResult, categoriesResult, linksResult] = await Promise.all([
      context.supabase.from("ads").select("id,name,image_url,target_url,placement,active,position").order("placement").order("position").order("id"),
      context.supabase.from("categories").select("id,name,slug,kind,position,visible").order("kind").order("position"),
      context.supabase.from("ad_categories").select("ad_id,category_id"),
    ]);
    if (adsResult.error || categoriesResult.error || linksResult.error) {
      throw new Error("Não foi possível carregar os banners.");
    }
    const categoryIds = new Map<string, string[]>();
    for (const link of linksResult.data ?? []) {
      categoryIds.set(link.ad_id, [...(categoryIds.get(link.ad_id) ?? []), link.category_id]);
    }
    const banners = await Promise.all(
      (adsResult.data ?? []).map(async (banner) => ({
        ...banner,
        resolved_image_url: await resolveMediaUrl(banner.image_url),
        category_ids: categoryIds.get(banner.id) ?? [],
      })),
    );
    return { banners, categories: categoriesResult.data ?? [] };
  });

export const saveBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => bannerInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const payload = {
      name: data.name,
      image_url: data.image_url,
      target_url: data.target_url,
      placement: data.placement,
      active: data.active,
      position: data.position,
    };
    let bannerId = data.id ?? "";
    if (bannerId) {
      const result = await context.supabase.from("ads").update(payload).eq("id", bannerId).select("id").maybeSingle();
      if (result.error || !result.data) throw new Error("Não foi possível salvar o banner.");
    } else {
      const result = await context.supabase.from("ads").insert(payload).select("id").single();
      if (result.error || !result.data) throw new Error("Não foi possível salvar o banner.");
      bannerId = result.data.id;
    }
    const removed = await context.supabase.from("ad_categories").delete().eq("ad_id", bannerId);
    if (removed.error) throw new Error("Não foi possível atualizar as categorias do banner.");
    const linked = await context.supabase.from("ad_categories").insert(
      [...new Set(data.category_ids)].map((categoryId) => ({ ad_id: bannerId, category_id: categoryId })),
    );
    if (linked.error) throw new Error("Não foi possível atualizar as categorias do banner.");
    return { id: bannerId };
  });

export const setBannerActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const result = await context.supabase.from("ads").update({ active: data.active }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível alterar o status do banner.");
    return { ok: true as const };
  });

export const deleteBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const result = await context.supabase.from("ads").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o banner.");
    return { ok: true as const };
  });
