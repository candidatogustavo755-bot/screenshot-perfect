export const ADMIN_SECTIONS = [
  { id: "overview", label: "Visão geral", access: "content" },
  { id: "news", label: "Notícias", access: "content" },
  { id: "categories", label: "Editorias", access: "admin" },
  { id: "headlines", label: "Manchetes", access: "editor" },
  { id: "cities", label: "Cidades e seleções", access: "admin" },
  { id: "ads", label: "Publicidade e comerciais", access: "admin" },
  { id: "submissions", label: "Envie sua Matéria", access: "editor" },
  { id: "teams", label: "Equipes", access: "admin" },
  { id: "subscribers", label: "Assinantes da Newsletter", access: "admin" },
  { id: "campaigns", label: "Envio de informativos", access: "admin" },
  { id: "notify", label: "Notificar todos os assinantes", access: "admin" },
  { id: "social", label: "Integração com redes sociais", access: "admin" },
  { id: "social-history", label: "Histórico de publicações sociais", access: "admin" },
  { id: "live", label: "Gerenciamento AO VIVO", access: "admin" },
  { id: "youtube", label: "Configurações do YouTube", access: "admin" },
  { id: "social-links", label: "Redes sociais e links", access: "admin" },
  { id: "translation", label: "Tradução do site", access: "admin" },
  { id: "pages", label: "Páginas institucionais", access: "admin" },
  { id: "media", label: "Biblioteca de imagens", access: "admin" },
  { id: "users", label: "Usuários e permissões", access: "principal" },
  { id: "settings", label: "Configurações gerais", access: "admin" },
  { id: "audience", label: "Audiência e Estatísticas", access: "admin" },
  { id: "seo", label: "SEO e Google Notícias", access: "editor" },
  { id: "notifications", label: "Notificações para Leitores", access: "admin" },
  { id: "journalists", label: "Gestão de Jornalistas", access: "admin" },
  { id: "corrections", label: "Correções dos leitores", access: "editor" },
  { id: "comments", label: "Moderação de comentários", access: "editor" },
] as const;

export type AdminSectionId = (typeof ADMIN_SECTIONS)[number]["id"];
export type AdminSectionAccess = (typeof ADMIN_SECTIONS)[number]["access"];

export function isAdminSection(value: string): value is AdminSectionId {
  return ADMIN_SECTIONS.some((section) => section.id === value);
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

export function extractYouTubeVideoId(value: string) {
  if (!value.trim()) return "";
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let candidate = "";
    if (host === "youtu.be") candidate = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      candidate = url.searchParams.get("v") ?? "";
      if (!candidate) {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "live", "shorts"].includes(parts[0] ?? "")) candidate = parts[1] ?? "";
      }
    }
    return /^[a-zA-Z0-9_-]{6,20}$/.test(candidate) ? candidate : "";
  } catch {
    return "";
  }
}

export function formatAdminDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
}

export const roleLabels: Record<string, string> = {
  principal_admin: "Administrador principal",
  admin: "Administrador",
  editor: "Editor",
  journalist: "Jornalista",
  contributor: "Colaborador",
};

export const articleStatusLabels: Record<string, string> = {
  draft: "Rascunho",
  review: "Em revisão",
  scheduled: "Agendada",
  published: "Publicada",
  unpublished: "Despublicada",
};

export const submissionStatusLabels: Record<string, string> = {
  new: "Nova",
  in_review: "Em análise",
  approved: "Aprovada",
  rejected: "Recusada",
  needs_info: "Aguardando informações",
  archived: "Arquivada",
};
