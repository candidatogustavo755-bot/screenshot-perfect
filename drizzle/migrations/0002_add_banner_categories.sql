CREATE TABLE public.ad_categories (
  ad_id uuid NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (ad_id, category_id)
);

CREATE INDEX ad_categories_category_id_idx ON public.ad_categories (category_id);

GRANT SELECT ON public.ad_categories TO anon;
GRANT SELECT, INSERT, DELETE ON public.ad_categories TO authenticated;
GRANT ALL ON public.ad_categories TO service_role;

ALTER TABLE public.ad_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public reads active ad categories"
ON public.ad_categories
FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.ads
    WHERE ads.id = ad_categories.ad_id
      AND ads.active = true
      AND (ads.starts_at IS NULL OR ads.starts_at <= now())
      AND (ads.ends_at IS NULL OR ads.ends_at > now())
  )
);

CREATE POLICY "staff reads ad categories"
ON public.ad_categories
FOR SELECT
TO authenticated
USING (
  public.is_admin((select auth.uid()))
  OR EXISTS (
    SELECT 1 FROM public.ads
    WHERE ads.id = ad_categories.ad_id
      AND ads.active = true
      AND (ads.starts_at IS NULL OR ads.starts_at <= now())
      AND (ads.ends_at IS NULL OR ads.ends_at > now())
  )
);

CREATE POLICY "admins insert ad categories"
ON public.ad_categories
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "admins delete ad categories"
ON public.ad_categories
FOR DELETE
TO authenticated
USING (public.is_admin((select auth.uid())));

CREATE POLICY "admins read news media"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'news-media' AND public.is_admin((select auth.uid())));

CREATE POLICY "admins upload news media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'news-media' AND public.is_admin((select auth.uid())));

CREATE POLICY "admins update news media"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'news-media' AND public.is_admin((select auth.uid())))
WITH CHECK (bucket_id = 'news-media' AND public.is_admin((select auth.uid())));

CREATE POLICY "admins delete news media"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'news-media' AND public.is_admin((select auth.uid())));