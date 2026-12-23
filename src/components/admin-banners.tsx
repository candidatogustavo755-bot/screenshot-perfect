import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageIcon, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adminBannersQueryOptions } from "@/lib/banners.queries";
import { deleteBanner, saveBanner, setBannerActive, type AdminBanner } from "@/lib/banners.functions";
import { organizeBanners, type BannerPlacement } from "@/lib/banners.shared";
import type { Category } from "@/lib/editorial.types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

type BannerDialog = { placement: BannerPlacement; banner: AdminBanner | null };

type BannerFormValues = {
  id?: string;
  placement: BannerPlacement;
  name: string;
  imageUrl: string;
  targetUrl: string;
  categoryIds: string[];
  active: boolean;
  position: number;
  file: File | null;
};

async function uploadBannerImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Escolha uma imagem JPG, PNG, WEBP ou GIF.");
  }
  if (file.size > 20 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 20 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  const path = `banners/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("news-media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Não foi possível enviar a imagem. Tente novamente.");
  return `storage://news-media/${path}`;
}

export function AdminBanners() {
  const { data } = useSuspenseQuery(adminBannersQueryOptions());
  const queryClient = useQueryClient();
  const save = useServerFn(saveBanner);
  const changeStatus = useServerFn(setBannerActive);
  const remove = useServerFn(deleteBanner);
  const [dialog, setDialog] = useState<BannerDialog | null>(null);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
  };
  const saveMutation = useMutation({
    mutationFn: async (values: BannerFormValues) => {
      const imageUrl = values.file ? await uploadBannerImage(values.file) : values.imageUrl.trim();
      return save({
        data: {
          ...(values.id ? { id: values.id } : {}),
          name: values.name.trim(),
          image_url: imageUrl,
          target_url: values.targetUrl.trim(),
          placement: values.placement,
          active: values.active,
          position: values.position,
          category_ids: values.categoryIds,
        },
      });
    },
    onSuccess: async () => {
      await refresh();
      setDialog(null);
    },
  });
  const statusMutation = useMutation({
    mutationFn: changeStatus,
    onSuccess: refresh,
  });
  const deleteMutation = useMutation({
    mutationFn: remove,
    onSuccess: refresh,
  });
  const sections = organizeBanners(data.banners);
  const categoryNames = new Map(data.categories.map((category) => [category.id, category.name]));

  function renderSection(placement: BannerPlacement, title: string, description: string) {
    const banners = sections[placement];
    return (
      <section className="border-t py-8" aria-labelledby={`banner-${placement}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id={`banner-${placement}`} className="font-display text-3xl font-bold">{title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          <Button type="button" onClick={() => setDialog({ placement, banner: null })}><Plus />Novo</Button>
        </div>
        <div className="mt-6 space-y-4">
          {banners.length === 0 && <p className="border border-dashed p-6 text-sm text-muted-foreground">Nenhum banner cadastrado nesta posição.</p>}
          {banners.map((banner) => (
            <article key={banner.id} className="grid gap-4 border p-4 sm:grid-cols-[150px_minmax(0,1fr)] lg:grid-cols-[180px_minmax(0,1fr)_auto]">
              <div className="flex h-24 items-center justify-center overflow-hidden bg-secondary">
                {banner.resolved_image_url ? <img src={banner.resolved_image_url} alt="" width={180} height={96} className="size-full object-contain" /> : <ImageIcon className="size-8 text-muted-foreground" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold">{banner.name || "Banner sem título"}</h3>
                  <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${banner.active ? "bg-success text-success-foreground" : "bg-secondary text-muted-foreground"}`}>{banner.active ? "Ativo" : "Inativo"}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Ordem: {banner.position} · {banner.target_url ? "Com link de destino" : "Sem link de destino"}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Categorias: {banner.category_ids.map((id) => categoryNames.get(id)).filter(Boolean).join(", ") || "Nenhuma categoria associada"}</p>
                <div className="mt-4 flex items-center gap-3 text-xs font-semibold">
                  <Switch checked={banner.active} onCheckedChange={(checked) => statusMutation.mutate({ data: { id: banner.id, active: checked } })} disabled={statusMutation.isPending} aria-label={`${banner.active ? "Desativar" : "Ativar"} ${banner.name || "banner"}`} />
                  <span>{banner.active ? "Exibindo no site quando associado" : "Oculto no site"}</span>
                </div>
              </div>
              <div className="flex items-start gap-2 sm:col-start-2 lg:col-start-auto">
                <Button type="button" variant="outline" size="sm" onClick={() => setDialog({ placement, banner })}><Pencil />Editar</Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${banner.name || "banner"}`}><Trash2 /></Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Excluir este banner?</AlertDialogTitle><AlertDialogDescription>O anúncio deixará de aparecer no site. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: banner.id } })} disabled={deleteMutation.isPending}>Excluir</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="mt-2">
      {renderSection("top", "Banner superior", "Banners exibidos acima do conteúdo das editorias e cidades selecionadas.")}
      {renderSection("bottom", "Banner inferior", "Banners exibidos abaixo do conteúdo das editorias e cidades selecionadas.")}
      {(saveMutation.isError || statusMutation.isError || deleteMutation.isError) && <p role="alert" className="mt-6 text-sm text-destructive">Não foi possível concluir a operação. Verifique os dados e tente novamente.</p>}
      <Dialog open={dialog !== null} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {dialog && <>
            <DialogHeader><DialogTitle>{dialog.banner ? "Editar banner" : "Novo banner"}</DialogTitle><DialogDescription>Preencha os dados do anúncio. O título é usado apenas para identificação no painel.</DialogDescription></DialogHeader>
            <BannerForm
              key={`${dialog.placement}-${dialog.banner?.id ?? "new"}`}
              banner={dialog.banner}
              placement={dialog.placement}
              categories={data.categories}
              pending={saveMutation.isPending}
              error={saveMutation.error instanceof Error ? saveMutation.error.message : ""}
              onCancel={() => setDialog(null)}
              onSave={(values) => saveMutation.mutate(values)}
            />
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BannerForm({ banner, placement, categories, pending, error, onCancel, onSave }: {
  banner: AdminBanner | null;
  placement: BannerPlacement;
  categories: Category[];
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSave: (values: BannerFormValues) => void;
}) {
  const [name, setName] = useState(banner?.name ?? "");
  const [imageUrl, setImageUrl] = useState(banner?.image_url ?? "");
  const [targetUrl, setTargetUrl] = useState(banner?.target_url ?? "");
  const [categoryIds, setCategoryIds] = useState<string[]>(banner?.category_ids ?? []);
  const [active, setActive] = useState(banner?.active ?? true);
  const [position, setPosition] = useState(String(banner?.position ?? 0));
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const previewUrl = file ? "" : banner?.resolved_image_url ?? (imageUrl.startsWith("https://") ? imageUrl : "");
  const editorials = categories.filter((category) => category.kind === "editorial");
  const cities = categories.filter((category) => category.kind === "city");

  function toggleCategory(id: string, checked: boolean) {
    setCategoryIds((current) => checked ? [...new Set([...current, id])] : current.filter((categoryId) => categoryId !== id));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!imageUrl.trim() && !file) {
      setFormError("Informe uma URL ou selecione um arquivo de imagem.");
      return;
    }
    if (!categoryIds.length) {
      setFormError("Selecione pelo menos uma categoria onde o anúncio aparece.");
      return;
    }
    onSave({
      ...(banner ? { id: banner.id } : {}),
      placement,
      name,
      imageUrl,
      targetUrl,
      categoryIds,
      active,
      position: Number.parseInt(position, 10) || 0,
      file,
    });
  }

  function renderCategories(title: string, items: Category[]) {
    return (
      <fieldset className="border p-4">
        <legend className="px-1 text-sm font-semibold">{title}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((category) => <div key={category.id} className="flex items-center gap-2">
            <Checkbox id={`category-${category.id}`} checked={categoryIds.includes(category.id)} onCheckedChange={(checked) => toggleCategory(category.id, checked === true)} />
            <Label htmlFor={`category-${category.id}`} className="cursor-pointer font-normal">{category.name}</Label>
          </div>)}
        </div>
      </fieldset>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="banner-image-url">Imagem do banner — URL</Label>
        <Input id="banner-image-url" type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." />
        <p className="text-xs text-muted-foreground">Ou selecione um arquivo abaixo. O arquivo enviado substitui a URL ao salvar.</p>
        <Input id="banner-image-file" aria-label="Arquivo de imagem do banner" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-auto py-2" />
        {file && <p className="text-xs text-muted-foreground">Arquivo selecionado: {file.name}</p>}
        {previewUrl && <img src={previewUrl} alt="Prévia do banner" width={800} height={200} className="max-h-36 w-full border bg-secondary object-contain" />}
      </div>
      <div className="space-y-2"><Label htmlFor="banner-name">Título interno (opcional)</Label><Input id="banner-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} placeholder="Ex.: Campanha de julho" /></div>
      <div className="space-y-2"><Label htmlFor="banner-target">Link ao clicar (opcional)</Label><Input id="banner-target" type="url" value={targetUrl} onChange={(event) => setTargetUrl(event.target.value)} placeholder="https://..." /></div>
      <div className="space-y-3"><Label>Categorias onde o anúncio aparece</Label>{renderCategories("Editorias", editorials)}{renderCategories("Cidades", cities)}</div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-y py-4">
        <div className="flex items-center gap-3"><Switch id="banner-active" checked={active} onCheckedChange={setActive} /><Label htmlFor="banner-active">Anúncio ativo</Label></div>
        <div className="flex items-center gap-3"><Label htmlFor="banner-position">Ordem</Label><Input id="banner-position" type="number" min={0} max={999999} step={1} value={position} onChange={(event) => setPosition(event.target.value)} className="w-28" /></div>
      </div>
      {(formError || error) && <p role="alert" className="text-sm text-destructive">{formError || error}</p>}
      <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancelar</Button><Button type="submit" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar</Button></div>
    </form>
  );
}
