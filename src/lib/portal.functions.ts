import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPublicClient } from "./public-client.server";
import { ARTICLE_SELECT, type Advertisement, type Article, type SocialLinks } from "./editorial.types";
import { resolveMediaUrl, resolveRecordMedia } from "./media.server";
import { organizeBanners } from "./banners.shared";

function required<T>(data: T | null, error: { message: string } | null) {
  if (error) throw new Error(error.message);
  return data;
}

export const getLayoutData = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const [navigationResult, socialResult, liveResult] = await Promise.all([
    supabase.from("navigation_items").select("id,menu,label,destination,position,visible").eq("visible", true).order("position"),
    supabase.from("site_settings").select("value").eq("key", "social_links").maybeSingle(),
    supabase.from("live_streams").select("id,active,title,video_url,channel_url,video_id,redirect_url,display_mode,auto_detect").eq("active", true).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return {
    navigation: required(navigationResult.data, navigationResult.error) ?? [],
    social: (socialResult.data?.value ?? {}) as SocialLinks,
    live: liveResult.data,
  };
});

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const [articlesResult, teamsResult, adsResult, categoriesResult, popularResult] = await Promise.all([
    supabase.from("articles").select(ARTICLE_SELECT).eq("status", "published").order("published_at", { ascending: false }).limit(30),
    supabase.from("teams").select("id,name,role,bio,photo_url,profile_url,active,position").eq("active", true).order("position"),
    supabase.from("ads").select("id,name,image_url,target_url,placement,active,position").eq("active", true).order("position"),
    supabase.from("categories").select("id,name,slug,kind,position,visible").eq("visible", true).order("position"),
    supabase.rpc("popular_article_stats", { limit_count: 5 }),
  ]);
  const articles = (await resolveRecordMedia(
    (required(articlesResult.data, articlesResult.error) ?? []) as unknown as Article[],
  )) as Article[];
  const popularIds = new Map((popularResult.data ?? []).map((row) => [row.article_id, Number(row.views)]));
  return {
    articles,
    popular: articles
      .filter((article) => popularIds.has(article.id))
      .sort((a, b) => (popularIds.get(b.id) ?? 0) - (popularIds.get(a.id) ?? 0)),
    popularViews: Object.fromEntries(popularIds),
    teams: required(teamsResult.data, teamsResult.error) ?? [],
    ads: required(adsResult.data, adsResult.error) ?? [],
    categories: required(categoriesResult.data, categoriesResult.error) ?? [],
  };
});

const slugInput = z.object({ slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9-]+$/) });

export const getCategoryData = createServerFn({ method: "GET" })
  .inputValidator((data) => slugInput.extend({ kind: z.enum(["editorial", "city"]) }).parse(data))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const category = await supabase.from("categories").select("id,name,slug,kind,position,visible").eq("slug", data.slug).eq("kind", data.kind).eq("visible", true).maybeSingle();
    if (category.error) throw new Error(category.error.message);
    if (!category.data) return null;
    const [articles, adLinks] = await Promise.all([
      supabase.from("articles").select(ARTICLE_SELECT).eq("status", "published").eq("category_id", category.data.id).order("published_at", { ascending: false }).limit(50),
      supabase.from("ad_categories").select("ad_id").eq("category_id", category.data.id),
    ]);
    if (adLinks.error) throw new Error(adLinks.error.message);
    const adIds = [...new Set((adLinks.data ?? []).map((link) => link.ad_id))];
    let banners: Advertisement[] = [];
    if (adIds.length) {
      const ads = await supabase.from("ads").select("id,name,image_url,target_url,placement,active,position").in("id", adIds).eq("active", true).order("placement").order("position").order("id");
      if (ads.error) throw new Error(ads.error.message);
      const resolved = await Promise.all((ads.data ?? []).map(async (banner) => {
        const imageUrl = await resolveMediaUrl(banner.image_url);
        return imageUrl ? { ...banner, image_url: imageUrl } : null;
      }));
      banners = resolved.filter((banner): banner is Advertisement => banner !== null);
    }
    return {
      category: category.data,
      articles: (await resolveRecordMedia((required(articles.data, articles.error) ?? []) as unknown as Article[])) as Article[],
      banners: organizeBanners(banners),
    };
  });

export const getArticleData = createServerFn({ method: "GET" })
  .inputValidator((data) => slugInput.parse(data))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const result = await supabase.from("articles").select(ARTICLE_SELECT).eq("status", "published").eq("slug", data.slug).maybeSingle();
    if (result.error) throw new Error(result.error.message);
    if (!result.data) return null;
    const article = (await resolveRecordMedia([result.data as unknown as Article]))[0];
    if (!article) return null;
    const [imagesResult, relatedResult] = await Promise.all([
      supabase.from("article_images").select("id,url,alt,position").eq("article_id", article.id).order("position"),
      article.category_id
        ? supabase.from("articles").select(ARTICLE_SELECT).eq("status", "published").eq("category_id", article.category_id).neq("id", article.id).order("published_at", { ascending: false }).limit(4)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const images = await Promise.all(
      (imagesResult.data ?? []).map(async (image) => ({ ...image, url: (await resolveMediaUrl(image.url)) ?? image.url })),
    );
    return {
      article,
      images,
      related: (await resolveRecordMedia((relatedResult.data ?? []) as unknown as Article[])) as Article[],
    };
  });

const searchInput = z.object({
  q: z.string().trim().max(120).default(""),
  category: z.string().trim().max(160).default(""),
  author: z.string().trim().max(120).default(""),
  date: z.string().trim().max(10).default(""),
});

export const searchArticles = createServerFn({ method: "GET" })
  .inputValidator((data) => searchInput.parse(data))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    let query = supabase.from("articles").select(ARTICLE_SELECT).eq("status", "published").order("published_at", { ascending: false }).limit(50);
    const cleanTerm = data.q.replace(/[%,().]/g, " ").trim();
    if (cleanTerm) query = query.or(`title.ilike.%${cleanTerm}%,subtitle.ilike.%${cleanTerm}%,content.ilike.%${cleanTerm}%,author_name.ilike.%${cleanTerm}%`);
    if (data.author) query = query.ilike("author_name", `%${data.author.replace(/[%,]/g, " ")}%`);
    if (data.date) query = query.gte("published_at", `${data.date}T00:00:00-03:00`).lt("published_at", `${data.date}T23:59:59-03:00`);
    if (data.category) {
      const category = await supabase.from("categories").select("id").eq("slug", data.category).maybeSingle();
      if (category.data) query = query.eq("category_id", category.data.id);
      else return { articles: [], categories: [] };
    }
    const [result, categories] = await Promise.all([
      query,
      supabase.from("categories").select("id,name,slug,kind,position,visible").eq("visible", true).order("name"),
    ]);
    return {
      articles: (await resolveRecordMedia((required(result.data, result.error) ?? []) as unknown as Article[])) as Article[],
      categories: required(categories.data, categories.error) ?? [],
    };
  });

export const getLivePage = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const result = await supabase.from("live_streams").select("id,active,title,video_url,channel_url,video_id,redirect_url,display_mode,auto_detect").eq("active", true).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return result.data;
});

export const getInstitutionalPage = createServerFn({ method: "GET" })
  .inputValidator((data) => slugInput.parse(data))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const result = await supabase.from("institutional_pages").select("id,slug,title,content").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

const newsletterInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  consent: z.literal(true),
});

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((data) => newsletterInput.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("newsletter_subscribers").upsert(
      {
        name: data.name,
        email: data.email.toLowerCase(),
        status: "active",
        consent_given: true,
        consent_text: "Concordo em receber os informativos do Jornal Popular e li a Política de Privacidade.",
        consented_at: new Date().toISOString(),
        unsubscribed_at: null,
      },
      { onConflict: "email" },
    );
    if (error) return { ok: false as const, message: "Não foi possível concluir a inscrição. Tente novamente." };
    return { ok: true as const };
  });

export const unsubscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ token: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
      .eq("unsubscribe_token", data.token)
      .select("id")
      .maybeSingle();
    if (error || !updated) return { ok: false as const };
    return { ok: true as const };
  });

const submissionSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(8).max(30),
  title: z.string().trim().min(4).max(180),
  category: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  location: z.string().trim().max(180),
  event_date: z.string().date(),
  description: z.string().trim().min(20).max(12000),
  turnstile_token: z.string().min(1),
  trap: z.string().max(0),
});

export const submitStory = createServerFn({ method: "POST" })
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Dados inválidos");
    const fields = Object.fromEntries(Array.from(data.entries()).filter(([, value]) => typeof value === "string"));
    return submissionSchema.parse(fields);
  })
  .handler(async ({ data }) => {
    if (data.trap) return { ok: true as const, id: null };
    const secret = process.env["TURNSTILE_SECRET_KEY"];
    if (!secret) return { ok: false as const, message: "O envio está temporariamente indisponível até a configuração da proteção anti-spam." };
    const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: data.turnstile_token }),
    });
    const outcome = (await verification.json()) as { success?: boolean };
    if (!verification.ok || !outcome.success) return { ok: false as const, message: "Não foi possível validar a proteção anti-spam. Tente novamente." };
    return { ok: false as const, message: "O formulário protegido ainda não recebeu os arquivos nesta solicitação." };
  });

export const submitCorrection = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    articleId: z.string().uuid(),
    name: z.string().trim().max(120),
    contact: z.string().trim().max(200),
    description: z.string().trim().min(10).max(5000),
    complementaryInfo: z.string().trim().max(5000),
  }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("correction_requests").insert({
      article_id: data.articleId,
      name: data.name || null,
      contact: data.contact || null,
      description: data.description,
      complementary_info: data.complementaryInfo,
    });
    if (error) return { ok: false as const };
    return { ok: true as const };
  });

export const recordPageView = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    articleId: z.string().uuid().nullable(),
    path: z.string().trim().max(300),
    sessionKey: z.string().trim().max(80),
    referrer: z.string().trim().max(500),
    device: z.string().trim().max(30),
  }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("page_views").insert({
      article_id: data.articleId,
      path: data.path,
      session_key: data.sessionKey,
      referrer: data.referrer || null,
      device: data.device,
    });
    return { ok: true as const };
  });

export const getTeamsData = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const result = await supabase.from("teams").select("id,name,role,bio,photo_url,profile_url,active,position").eq("active", true).order("position");
  return required(result.data, result.error) ?? [];
});
