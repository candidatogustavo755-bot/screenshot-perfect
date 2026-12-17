export type NavigationItem = {
  id: string;
  menu: string;
  label: string;
  destination: string;
  position: number;
  visible: boolean;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  kind: string;
  position: number;
  visible: boolean;
};

export type Article = {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  category_id: string | null;
  author_id: string | null;
  author_name: string;
  status: "draft" | "review" | "scheduled" | "published" | "unpublished";
  featured: boolean;
  headline: boolean;
  cover_url: string | null;
  cover_alt: string;
  video_url: string | null;
  seo_title: string;
  seo_description: string;
  keywords: string[];
  correction_note: string | null;
  published_at: string | null;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
  category: Pick<Category, "name" | "slug" | "kind"> | null;
};

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo_url: string | null;
  profile_url: string | null;
  active: boolean;
  position: number;
};

export type Advertisement = {
  id: string;
  name: string;
  image_url: string;
  target_url: string;
  placement: string;
  active: boolean;
  position: number;
};

export type LiveStream = {
  id: string;
  active: boolean;
  title: string;
  video_url: string;
  channel_url: string;
  video_id: string;
  redirect_url: string;
  display_mode: string;
  auto_detect: boolean;
};

export type SocialLinks = {
  instagram?: string;
  facebook?: string;
  youtube?: string;
  tiktok?: string;
  whatsapp?: string;
};

export const ARTICLE_SELECT =
  "id,title,subtitle,slug,content,category_id,author_id,author_name,status,featured,headline,cover_url,cover_alt,video_url,seo_title,seo_description,keywords,correction_note,published_at,scheduled_for,created_at,updated_at,category:categories(name,slug,kind)";

export function formatArticleDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
}
