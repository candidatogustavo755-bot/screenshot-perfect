import type { Database } from "@/integrations/supabase/types";
import type { Article, Category, LiveStream, NavigationItem, TeamMember } from "./editorial.types";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export type AdminPermissions = {
  admin: boolean;
  principal: boolean;
  canPublish: boolean;
  journalist: boolean;
};

export type AdminArticle = Article & {
  editor_id: string | null;
  publisher_id: string | null;
  resolved_cover_url: string | null;
};

export type AdminRevision = Row<"article_revisions">;
export type AdminTeam = TeamMember & { resolved_photo_url: string | null };
export type AdminJournalist = Row<"journalists"> & { resolved_photo_url: string | null };
export type AdminSubmission = Row<"submissions">;
export type AdminSubmissionFile = Row<"submission_files"> & { resolved_url: string | null };
export type AdminSubscriber = Row<"newsletter_subscribers">;
export type AdminCampaign = Row<"newsletter_campaigns">;
export type AdminDelivery = Row<"newsletter_deliveries">;
export type AdminSocialIntegration = Row<"social_integrations">;
export type AdminInstitutionalPage = Row<"institutional_pages">;
export type AdminUserRole = Row<"user_roles">;
export type AdminProfile = Pick<Row<"profiles">, "id" | "full_name" | "avatar_url">;
export type AdminAuthorizedEmail = Row<"authorized_emails">;
export type AdminCorrection = Row<"correction_requests">;
export type AdminComment = Row<"comments">;
export type AdminReaderNotification = Row<"reader_notifications">;
export type AdminSiteSetting = Pick<Row<"site_settings">, "key" | "value" | "is_public">;

export type AdminWorkspace = {
  permissions: AdminPermissions;
  youtubeConfigured: boolean;
  articles: AdminArticle[];
  categories: Category[];
  revisions: AdminRevision[];
  teams: AdminTeam[];
  journalists: AdminJournalist[];
  submissions: AdminSubmission[];
  submissionFiles: AdminSubmissionFile[];
  subscribers: AdminSubscriber[];
  campaigns: AdminCampaign[];
  deliveries: AdminDelivery[];
  socialIntegrations: AdminSocialIntegration[];
  live: LiveStream | null;
  pages: AdminInstitutionalPage[];
  navigation: NavigationItem[];
  userRoles: AdminUserRole[];
  profiles: AdminProfile[];
  authorizedEmails: AdminAuthorizedEmail[];
  corrections: AdminCorrection[];
  comments: AdminComment[];
  notifications: AdminReaderNotification[];
  settings: AdminSiteSetting[];
  counts: {
    articles: number;
    submissions: number;
    subscribers: number;
    comments: number;
  };
};

export type AudienceNamedValue = { name: string; views: number; kind?: string };
export type AudienceArticleValue = { id: string; title: string; slug: string; views: number };
export type AudienceDayValue = { day: string; views: number };

export type AdminAudienceStats = {
  total_views: number;
  unique_visitors: number;
  average_seconds: number;
  views_today: number;
  by_day: AudienceDayValue[];
  top_articles: AudienceArticleValue[];
  least_articles: AudienceArticleValue[];
  by_category: AudienceNamedValue[];
  by_device: AudienceNamedValue[];
  by_referrer: AudienceNamedValue[];
};

export type AdminMediaItem = {
  name: string;
  path: string;
  url: string | null;
  size: number;
  created_at: string | null;
};
