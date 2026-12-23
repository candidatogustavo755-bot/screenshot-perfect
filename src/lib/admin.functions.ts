import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { ARTICLE_SELECT, type Article, type Category, type LiveStream, type NavigationItem } from "./editorial.types";
import { resolveMediaUrl } from "./media.server";
import { extractYouTubeVideoId, slugify } from "./admin.shared";
import type { AdminArticle, AdminAudienceStats, AdminMediaItem, AdminPermissions, AdminWorkspace } from "./admin.types";

type AuthContext = { supabase: SupabaseClient<Database>; userId: string };

const idInput = z.object({ id: z.string().uuid() });
const optionalUrl = z.string().trim().max(2000).refine((value) => !value || /^https?:\/\//.test(value), "Use um link http:// ou https:// válido.");
const optionalMedia = z.string().trim().max(2000).refine((value) => !value || /^https:\/\//.test(value) || /^storage:\/\/news-media\/.+/.test(value), "Use uma URL HTTPS ou uma imagem enviada ao portal.");
const nullableId = z.string().uuid().nullable();
const roleInput = z.enum(["principal_admin", "admin", "editor", "journalist", "contributor"]);

async function roleCheck(supabase: SupabaseClient<Database>, userId: string, name: "is_admin" | "is_principal" | "can_publish") {
  const { data, error } = await supabase.rpc(name, { _user_id: userId });
  return !error && data === true;
}

async function getPermissions(supabase: SupabaseClient<Database>, userId: string): Promise<AdminPermissions> {
  const [admin, principal, canPublish, journalist] = await Promise.all([
    roleCheck(supabase, userId, "is_admin"),
    roleCheck(supabase, userId, "is_principal"),
    roleCheck(supabase, userId, "can_publish"),
    supabase.rpc("has_role", { _user_id: userId, _role: "journalist" }).then((result) => !result.error && result.data === true),
  ]);
  return { admin, principal, canPublish, journalist };
}

async function assertAdmin(context: AuthContext) {
  if (!(await roleCheck(context.supabase, context.userId, "is_admin"))) throw new Error("Acesso restrito a administradores.");
}

async function assertPrincipal(context: AuthContext) {
  if (!(await roleCheck(context.supabase, context.userId, "is_principal"))) throw new Error("Somente o administrador principal pode alterar acessos.");
}

async function assertEditor(context: AuthContext) {
  if (!(await roleCheck(context.supabase, context.userId, "can_publish"))) throw new Error("Acesso restrito à redação.");
}

const ADMIN_ARTICLE_SELECT = `${ARTICLE_SELECT},editor_id,publisher_id`;

export const getAdminWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const permissions = await getPermissions(context.supabase, context.userId);
    if (!permissions.admin && !permissions.canPublish && !permissions.journalist) {
      throw new Error("Sua conta ainda não possui uma função autorizada no painel.");
    }

    const [articlesResult, categoriesResult, revisionsResult, correctionsResult, commentsResult] = await Promise.all([
      context.supabase.from("articles").select(ADMIN_ARTICLE_SELECT, { count: "exact" }).order("created_at", { ascending: false }).limit(200),
      context.supabase.from("categories").select("id,name,slug,kind,position,visible").order("kind").order("position"),
      context.supabase.from("article_revisions").select("*").order("created_at", { ascending: false }).limit(100),
      permissions.canPublish
        ? context.supabase.from("correction_requests").select("*").order("created_at", { ascending: false }).limit(200)
        : Promise.resolve({ data: [], error: null }),
      permissions.canPublish
        ? context.supabase.from("comments").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(200)
        : Promise.resolve({ data: [], error: null, count: 0 }),
    ]);
    if (articlesResult.error || categoriesResult.error || revisionsResult.error || correctionsResult.error || commentsResult.error) {
      throw new Error("Não foi possível carregar os dados editoriais.");
    }

    let teams: AdminWorkspace["teams"] = [];
    let journalists: AdminWorkspace["journalists"] = [];
    let submissions: AdminWorkspace["submissions"] = [];
    let submissionFiles: AdminWorkspace["submissionFiles"] = [];
    let subscribers: AdminWorkspace["subscribers"] = [];
    let campaigns: AdminWorkspace["campaigns"] = [];
    let deliveries: AdminWorkspace["deliveries"] = [];
    let socialIntegrations: AdminWorkspace["socialIntegrations"] = [];
    let live: LiveStream | null = null;
    let pages: AdminWorkspace["pages"] = [];
    let navigation: NavigationItem[] = [];
    let userRoles: AdminWorkspace["userRoles"] = [];
    let profiles: AdminWorkspace["profiles"] = [];
    let authorizedEmails: AdminWorkspace["authorizedEmails"] = [];
    let notifications: AdminWorkspace["notifications"] = [];
    let settings: AdminWorkspace["settings"] = [];
    let submissionCount = 0;
    let subscriberCount = 0;

    if (permissions.admin) {
      const [
        teamsResult,
        journalistsResult,
        submissionsResult,
        filesResult,
        subscribersResult,
        campaignsResult,
        deliveriesResult,
        socialResult,
        liveResult,
        pagesResult,
        navigationResult,
        rolesResult,
        profilesResult,
        authorizedResult,
        notificationsResult,
        settingsResult,
      ] = await Promise.all([
        context.supabase.from("teams").select("id,name,role,bio,photo_url,profile_url,active,position").order("position"),
        context.supabase.from("journalists").select("*").order("full_name"),
        context.supabase.from("submissions").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(200),
        context.supabase.from("submission_files").select("*").order("created_at", { ascending: false }).limit(200),
        context.supabase.from("newsletter_subscribers").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(500),
        context.supabase.from("newsletter_campaigns").select("*").order("created_at", { ascending: false }).limit(100),
        context.supabase.from("newsletter_deliveries").select("*").order("created_at", { ascending: false }).limit(200),
        context.supabase.from("social_integrations").select("*").order("platform"),
        context.supabase.from("live_streams").select("id,active,title,video_url,channel_url,video_id,redirect_url,display_mode,auto_detect").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
        context.supabase.from("institutional_pages").select("*").order("title"),
        context.supabase.from("navigation_items").select("id,menu,label,destination,position,visible").order("menu").order("position"),
        context.supabase.from("user_roles").select("*").order("created_at"),
        context.supabase.from("profiles").select("id,full_name,avatar_url"),
        context.supabase.from("authorized_emails").select("*").order("email"),
        context.supabase.from("reader_notifications").select("*").order("created_at", { ascending: false }).limit(100),
        context.supabase.from("site_settings").select("key,value,is_public").order("key"),
      ]);
      const results = [teamsResult, journalistsResult, submissionsResult, filesResult, subscribersResult, campaignsResult, deliveriesResult, socialResult, liveResult, pagesResult, navigationResult, rolesResult, profilesResult, authorizedResult, notificationsResult, settingsResult];
      if (results.some((result) => result.error)) throw new Error("Não foi possível carregar todos os módulos administrativos.");

      teams = await Promise.all((teamsResult.data ?? []).map(async (member) => ({ ...member, resolved_photo_url: await resolveMediaUrl(member.photo_url) })));
      journalists = await Promise.all((journalistsResult.data ?? []).map(async (journalist) => ({ ...journalist, resolved_photo_url: await resolveMediaUrl(journalist.photo_url) })));
      submissions = submissionsResult.data ?? [];
      submissionFiles = await Promise.all((filesResult.data ?? []).map(async (file) => ({ ...file, resolved_url: await resolveMediaUrl(`storage://submission-files/${file.storage_path}`) })));
      subscribers = subscribersResult.data ?? [];
      campaigns = campaignsResult.data ?? [];
      deliveries = deliveriesResult.data ?? [];
      socialIntegrations = socialResult.data ?? [];
      live = liveResult.data;
      pages = pagesResult.data ?? [];
      navigation = navigationResult.data ?? [];
      userRoles = rolesResult.data ?? [];
      profiles = profilesResult.data ?? [];
      authorizedEmails = authorizedResult.data ?? [];
      notifications = notificationsResult.data ?? [];
      settings = settingsResult.data ?? [];
      submissionCount = submissionsResult.count ?? 0;
      subscriberCount = subscribersResult.count ?? 0;
    }

    const articles = await Promise.all(
      ((articlesResult.data ?? []) as unknown as Article[]).map(async (article) => ({
        ...(article as AdminArticle),
        resolved_cover_url: await resolveMediaUrl(article.cover_url),
      })),
    );

    const workspace: AdminWorkspace = {
      permissions,
      youtubeConfigured: Boolean(process.env["YOUTUBE_API_KEY"]),
      articles,
      categories: (categoriesResult.data ?? []) as Category[],
      revisions: revisionsResult.data ?? [],
      teams,
      journalists,
      submissions,
      submissionFiles,
      subscribers,
      campaigns,
      deliveries,
      socialIntegrations,
      live,
      pages,
      navigation,
      userRoles,
      profiles,
      authorizedEmails,
      corrections: correctionsResult.data ?? [],
      comments: commentsResult.data ?? [],
      notifications,
      settings,
      counts: {
        articles: articlesResult.count ?? 0,
        submissions: submissionCount,
        subscribers: subscriberCount,
        comments: "count" in commentsResult ? commentsResult.count ?? 0 : 0,
      },
    };
    return workspace;
  });

const articleInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().max(500),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  content: z.string().trim().min(1).max(100000),
  category_id: nullableId,
  author_name: z.string().trim().min(2).max(120),
  status: z.enum(["draft", "review", "scheduled", "published", "unpublished"]),
  featured: z.boolean(),
  headline: z.boolean(),
  cover_url: optionalMedia,
  cover_alt: z.string().trim().max(300),
  video_url: optionalUrl,
  seo_title: z.string().trim().max(200),
  seo_description: z.string().trim().max(500),
  keywords: z.array(z.string().trim().min(1).max(60)).max(30),
  correction_note: z.string().trim().max(5000),
  published_at: z.string().datetime().nullable(),
  scheduled_for: z.string().datetime().nullable(),
});

export const saveArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => articleInput.parse(data))
  .handler(async ({ data, context }) => {
    const permissions = await getPermissions(context.supabase, context.userId);
    if (!permissions.canPublish && !permissions.journalist) throw new Error("Acesso restrito à redação.");
    if (!permissions.canPublish && !["draft", "review"].includes(data.status)) {
      throw new Error("Jornalistas podem salvar apenas rascunhos ou enviar para revisão.");
    }
    const now = new Date().toISOString();
    const payload = {
      title: data.title,
      subtitle: data.subtitle,
      slug: data.slug,
      content: data.content,
      category_id: data.category_id,
      author_name: data.author_name,
      status: data.status,
      featured: data.featured,
      headline: data.headline,
      cover_url: data.cover_url || null,
      cover_alt: data.cover_alt,
      video_url: data.video_url || null,
      seo_title: data.seo_title,
      seo_description: data.seo_description,
      keywords: data.keywords,
      correction_note: data.correction_note || null,
      published_at: data.status === "published" ? data.published_at ?? now : data.published_at,
      scheduled_for: data.status === "scheduled" ? data.scheduled_for : null,
      editor_id: context.userId,
      publisher_id: data.status === "published" ? context.userId : null,
    };
    if (data.id) {
      const result = await context.supabase.from("articles").update(payload).eq("id", data.id).select("id").maybeSingle();
      if (result.error || !result.data) throw new Error("Não foi possível salvar a notícia. Verifique o título, a URL e suas permissões.");
      return { id: result.data.id };
    }
    const result = await context.supabase.from("articles").insert({ ...payload, author_id: context.userId }).select("id").single();
    if (result.error || !result.data) throw new Error("Não foi possível criar a notícia. Verifique se a URL já existe.");
    return { id: result.data.id };
  });

export const deleteArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("articles").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir a notícia.");
    return { ok: true as const };
  });

export const setArticleFlag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), field: z.enum(["featured", "headline"]), value: z.boolean() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertEditor(context);
    const result = await context.supabase.from("articles").update({ [data.field]: data.value, editor_id: context.userId }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível atualizar a notícia.");
    return { ok: true as const };
  });

const categoryInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  kind: z.enum(["editorial", "city"]),
  position: z.number().int().min(0).max(999999),
  visible: z.boolean(),
});

export const saveCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => categoryInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { name: data.name, slug: data.slug, kind: data.kind, position: data.position, visible: data.visible };
    const result = data.id
      ? await context.supabase.from("categories").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("categories").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar a editoria. Verifique se a URL já existe.");
    return { id: result.data.id };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("categories").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir. Remova ou reclassifique as notícias associadas antes.");
    return { ok: true as const };
  });

const teamInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(5000),
  photo_url: optionalMedia,
  profile_url: optionalUrl,
  active: z.boolean(),
  position: z.number().int().min(0).max(999999),
});

export const saveTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => teamInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { name: data.name, role: data.role, bio: data.bio, photo_url: data.photo_url || null, profile_url: data.profile_url || null, active: data.active, position: data.position };
    const result = data.id
      ? await context.supabase.from("teams").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("teams").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar o membro da equipe.");
    return { id: result.data.id };
  });

export const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("teams").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o membro da equipe.");
    return { ok: true as const };
  });

const journalistInput = z.object({
  id: z.string().uuid().optional(),
  full_name: z.string().trim().min(2).max(120),
  photo_url: optionalMedia,
  job_title: z.string().trim().min(2).max(120),
  biography: z.string().trim().max(5000),
  email: z.string().trim().email().max(200),
  beats: z.array(z.string().trim().min(1).max(100)).max(30),
  active: z.boolean(),
  public_author: z.boolean(),
});

export const saveJournalist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => journalistInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { full_name: data.full_name, photo_url: data.photo_url || null, job_title: data.job_title, biography: data.biography, email: data.email.toLowerCase(), beats: data.beats, active: data.active, public_author: data.public_author };
    const result = data.id
      ? await context.supabase.from("journalists").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("journalists").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar o jornalista.");
    return { id: result.data.id };
  });

export const deleteJournalist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("journalists").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o jornalista.");
    return { ok: true as const };
  });

export const updateSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    status: z.enum(["new", "in_review", "approved", "rejected", "needs_info", "archived"]),
    reviewer_notes: z.string().trim().max(5000),
  }).parse(data))
  .handler(async ({ data, context }) => {
    await assertEditor(context);
    const result = await context.supabase.from("submissions").update({ status: data.status, reviewer_notes: data.reviewer_notes, reviewer_id: context.userId }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível atualizar a submissão.");
    return { ok: true as const };
  });

export const convertSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertEditor(context);
    const submissionResult = await context.supabase.from("submissions").select("*").eq("id", data.id).maybeSingle();
    if (submissionResult.error || !submissionResult.data) throw new Error("Submissão não encontrada.");
    const submission = submissionResult.data;
    if (submission.status !== "approved") throw new Error("Aprove a submissão antes de convertê-la em notícia.");
    if (submission.converted_article_id) throw new Error("Esta submissão já foi convertida em notícia.");
    const slug = `${slugify(submission.title) || "materia"}-${submission.id.slice(0, 8)}`;
    const articleResult = await context.supabase.from("articles").insert({
      title: submission.title,
      subtitle: "",
      slug,
      content: submission.description,
      category_id: null,
      author_id: context.userId,
      author_name: submission.full_name,
      status: "draft",
      featured: false,
      headline: false,
      cover_url: null,
      cover_alt: "",
      video_url: null,
      seo_title: submission.title,
      seo_description: submission.description.slice(0, 160),
      keywords: [],
      correction_note: null,
      published_at: null,
      scheduled_for: null,
      editor_id: context.userId,
      publisher_id: null,
    }).select("id").single();
    if (articleResult.error || !articleResult.data) throw new Error("Não foi possível criar o rascunho.");
    const updated = await context.supabase.from("submissions").update({ converted_article_id: articleResult.data.id, reviewer_id: context.userId }).eq("id", submission.id);
    if (updated.error) throw new Error("O rascunho foi criado, mas a submissão não pôde ser vinculada. Verifique antes de tentar novamente.");
    return { id: articleResult.data.id };
  });

export const updateCorrection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: z.enum(["new", "in_review", "answered", "archived"]), response: z.string().trim().max(5000) }).parse(data))
  .handler(async ({ data, context }) => {
    await assertEditor(context);
    const result = await context.supabase.from("correction_requests").update({ status: data.status, response: data.response, reviewer_id: context.userId }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível atualizar a solicitação.");
    return { ok: true as const };
  });

export const updateComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: z.enum(["pending", "approved", "rejected", "spam"]) }).parse(data))
  .handler(async ({ data, context }) => {
    await assertEditor(context);
    const result = await context.supabase.from("comments").update({ status: data.status }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível moderar o comentário.");
    return { ok: true as const };
  });

export const deleteComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("comments").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o comentário.");
    return { ok: true as const };
  });

export const updateSubscriberStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: z.enum(["active", "unsubscribed"]) }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("newsletter_subscribers").update({ status: data.status, unsubscribed_at: data.status === "unsubscribed" ? new Date().toISOString() : null }).eq("id", data.id).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível atualizar o assinante.");
    return { ok: true as const };
  });

const campaignInput = z.object({
  id: z.string().uuid().optional(),
  article_id: nullableId,
  subject: z.string().trim().min(2).max(200),
  preheader: z.string().trim().max(300),
  custom_message: z.string().trim().max(10000),
  status: z.enum(["draft", "ready"]),
});

export const saveCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => campaignInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { article_id: data.article_id, subject: data.subject, preheader: data.preheader, custom_message: data.custom_message, status: data.status };
    const result = data.id
      ? await context.supabase.from("newsletter_campaigns").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("newsletter_campaigns").insert({ ...payload, created_by: context.userId }).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar o informativo.");
    return { id: result.data.id };
  });

export const deleteCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("newsletter_campaigns").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o informativo. Campanhas com entregas devem ser preservadas.");
    return { ok: true as const };
  });

const socialInput = z.object({
  id: z.string().uuid().optional(),
  platform: z.enum(["instagram", "facebook", "youtube", "tiktok", "whatsapp"]),
  external_url: optionalUrl,
  enabled: z.boolean(),
  publication_mode: z.enum(["manual", "automatic"]),
  beats: z.array(z.string().trim().min(1).max(100)).max(30),
  share_text: z.string().trim().max(5000),
});

export const saveSocialIntegration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => socialInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    if (data.publication_mode === "automatic") throw new Error("A publicação automática exige uma integração oficial configurada. Use o modo manual.");
    const payload = { platform: data.platform, external_url: data.external_url, enabled: data.enabled, status: data.enabled ? "manual" : "disabled", publication_mode: "manual", beats: data.beats, settings: { share_text: data.share_text }, last_error: null };
    const result = data.id
      ? await context.supabase.from("social_integrations").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("social_integrations").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar a integração.");
    return { id: result.data.id };
  });

const liveInput = z.object({
  id: z.string().uuid().optional(),
  active: z.boolean(),
  title: z.string().trim().min(2).max(200),
  video_url: optionalUrl,
  channel_url: optionalUrl,
  redirect_url: optionalUrl,
  display_mode: z.enum(["embed", "page"]),
  auto_detect: z.boolean(),
});

export const saveLiveStream = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => liveInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const videoId = extractYouTubeVideoId(data.video_url);
    if (data.active && !videoId) throw new Error("Para ativar manualmente, informe o link de uma transmissão específica do YouTube.");
    if (data.auto_detect && !process.env["YOUTUBE_API_KEY"]) throw new Error("A detecção automática exige a configuração da YouTube Data API. Mantenha o controle manual.");
    const payload = { active: data.active, title: data.title, video_url: data.video_url, channel_url: data.channel_url, video_id: videoId, redirect_url: data.redirect_url, display_mode: data.display_mode, auto_detect: data.auto_detect, updated_by: context.userId };
    const result = data.id
      ? await context.supabase.from("live_streams").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("live_streams").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar o Ao Vivo.");
    return { id: result.data.id, video_id: videoId };
  });

const pageInput = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(1).max(100000),
  published: z.boolean(),
});

export const saveInstitutionalPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => pageInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { slug: data.slug, title: data.title, content: data.content, published: data.published };
    const result = data.id
      ? await context.supabase.from("institutional_pages").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("institutional_pages").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar a página. Verifique se a URL já existe.");
    return { id: result.data.id };
  });

export const deleteInstitutionalPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("institutional_pages").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir a página.");
    return { ok: true as const };
  });

const navigationInput = z.object({
  id: z.string().uuid().optional(),
  menu: z.enum(["main", "cities", "footer"]),
  label: z.string().trim().min(2).max(100),
  destination: z.string().trim().min(1).max(500),
  position: z.number().int().min(0).max(999999),
  visible: z.boolean(),
});

export const saveNavigationItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => navigationInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { menu: data.menu, label: data.label, destination: data.destination, position: data.position, visible: data.visible };
    const result = data.id
      ? await context.supabase.from("navigation_items").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("navigation_items").insert(payload).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar o item de menu.");
    return { id: result.data.id };
  });

export const deleteNavigationItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("navigation_items").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir o item de menu.");
    return { ok: true as const };
  });

export const saveAuthorizedEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ email: z.string().trim().email().max(200), role: roleInput }).parse(data))
  .handler(async ({ data, context }) => {
    await assertPrincipal(context);
    const result = await context.supabase.from("authorized_emails").upsert({ email: data.email.toLowerCase(), role: data.role, invited_by: context.userId }, { onConflict: "email" }).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível autorizar o e-mail.");
    return { id: result.data.id };
  });

export const deleteAuthorizedEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertPrincipal(context);
    const result = await context.supabase.from("authorized_emails").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível remover a autorização.");
    return { ok: true as const };
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ user_id: z.string().uuid(), role: roleInput }).parse(data))
  .handler(async ({ data, context }) => {
    await assertPrincipal(context);
    if (data.user_id === context.userId && data.role !== "principal_admin") throw new Error("Você não pode remover sua própria função de administrador principal.");
    const existing = await context.supabase.from("user_roles").select("id").eq("user_id", data.user_id).order("created_at").limit(1).maybeSingle();
    if (existing.error) throw new Error("Não foi possível consultar o usuário.");
    const result = existing.data
      ? await context.supabase.from("user_roles").update({ role: data.role }).eq("id", existing.data.id).select("id").maybeSingle()
      : await context.supabase.from("user_roles").insert({ user_id: data.user_id, role: data.role }).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível alterar a função do usuário.");
    return { ok: true as const };
  });

export const saveSiteSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    key: z.enum(["social_links", "general_settings", "translation_settings", "seo_settings", "comments_settings"]),
    value: z.unknown(),
    is_public: z.boolean(),
  }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("site_settings").upsert({ key: data.key, value: data.value, is_public: data.is_public, updated_by: context.userId }, { onConflict: "key" }).select("key").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar as configurações.");
    return { ok: true as const };
  });

const notificationInput = z.object({
  id: z.string().uuid().optional(),
  article_id: nullableId,
  title: z.string().trim().min(2).max(200),
  message: z.string().trim().min(2).max(1000),
  image_url: optionalMedia,
});

export const saveReaderNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => notificationInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const payload = { article_id: data.article_id, title: data.title, message: data.message, image_url: data.image_url || null, status: "draft", sent_at: null };
    const result = data.id
      ? await context.supabase.from("reader_notifications").update(payload).eq("id", data.id).select("id").maybeSingle()
      : await context.supabase.from("reader_notifications").insert({ ...payload, created_by: context.userId }).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Não foi possível salvar a notificação.");
    return { id: result.data.id };
  });

export const deleteReaderNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idInput.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.from("reader_notifications").delete().eq("id", data.id);
    if (result.error) throw new Error("Não foi possível excluir a notificação.");
    return { ok: true as const };
  });

export const getAudienceStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const result = await context.supabase.rpc("admin_audience_stats");
    if (result.error || !result.data) throw new Error("Não foi possível carregar a audiência.");
    return result.data as unknown as AdminAudienceStats;
  });

export const getMediaLibrary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const result = await context.supabase.storage.from("news-media").list("media", { limit: 100, sortBy: { column: "created_at", order: "desc" } });
    if (result.error) throw new Error("Não foi possível carregar a biblioteca de imagens.");
    const files = (result.data ?? []).filter((file) => Boolean(file.id));
    const items: AdminMediaItem[] = await Promise.all(files.map(async (file) => {
      const path = `media/${file.name}`;
      const size = typeof file.metadata?.["size"] === "number" ? file.metadata["size"] : 0;
      return { name: file.name, path, url: await resolveMediaUrl(`storage://news-media/${path}`), size, created_at: file.created_at ?? null };
    }));
    return { items };
  });

export const deleteMediaItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ path: z.string().regex(/^media\/[a-zA-Z0-9._-]+$/) }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const result = await context.supabase.storage.from("news-media").remove([data.path]);
    if (result.error) throw new Error("Não foi possível excluir a imagem.");
    return { ok: true as const };
  });
