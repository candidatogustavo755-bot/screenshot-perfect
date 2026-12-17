import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function resolveMediaUrl(url: string | null) {
  if (!url || !url.startsWith("storage://")) return url;
  const withoutScheme = url.slice("storage://".length);
  const separator = withoutScheme.indexOf("/");
  if (separator < 1) return null;
  const bucket = withoutScheme.slice(0, separator);
  const path = withoutScheme.slice(separator + 1);
  if (!bucket || !path || !["news-media", "submission-files"].includes(bucket)) return null;
  const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

export async function resolveRecordMedia<T extends { cover_url: string | null }>(records: T[]) {
  return Promise.all(
    records.map(async (record) => ({
      ...record,
      cover_url: await resolveMediaUrl(record.cover_url),
    })),
  );
}
