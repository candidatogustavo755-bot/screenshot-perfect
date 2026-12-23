import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
      <div>
        <h2 className="font-display text-4xl font-bold">{title}</h2>
        {description && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="mt-6 border border-dashed p-6 text-sm text-muted-foreground">{children}</p>;
}

export function StatusBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" }) {
  const classes = {
    neutral: "bg-secondary text-muted-foreground",
    success: "bg-success text-success-foreground",
    warning: "bg-warning text-warning-foreground",
    danger: "bg-destructive text-destructive-foreground",
  };
  return <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${classes[tone]}`}>{children}</span>;
}

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="mt-4 text-sm text-destructive">{error instanceof Error ? error.message : "Não foi possível concluir a operação."}</p>;
}

export function useAdminRefresh() {
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-workspace"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-media"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-audience"] });
  };
}

export async function uploadNewsMedia(file: File, folder: "articles" | "teams" | "journalists" | "media") {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) throw new Error("Escolha uma imagem JPG, PNG, WEBP ou GIF.");
  if (file.size > 20 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 20 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("news-media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Não foi possível enviar a imagem. Tente novamente.");
  return `storage://news-media/${path}`;
}

export function formatBytes(value: number) {
  if (!value) return "—";
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}
