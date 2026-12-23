import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteArticle, deleteCategory, deleteJournalist, saveArticle, saveCategory, saveJournalist, setArticleFlag } from "@/lib/admin.functions";
import type { AdminArticle, AdminJournalist, AdminWorkspace } from "@/lib/admin.types";
import { articleStatusLabels, formatAdminDate, slugify } from "@/lib/admin.shared";
import type { Category } from "@/lib/editorial.types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EmptyState, FormError, SectionHeader, StatusBadge, uploadNewsMedia, useAdminRefresh } from "./admin-ui";

function toDateTimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

type ArticleFormValues = {
  id?: string;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  category_id: string | null;
  author_name: string;
  status: AdminArticle["status"];
  featured: boolean;
  headline: boolean;
  cover_url: string;
  cover_alt: string;
  video_url: string;
  seo_title: string;
  seo_description: string;
  keywords: string[];
  correction_note: string;
  published_at: string | null;
  scheduled_for: string | null;
  file: File | null;
};

export function AdminNews({ data }: { data: AdminWorkspace }) {
  const [editing, setEditing] = useState<AdminArticle | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const save = useServerFn(saveArticle);
  const remove = useServerFn(deleteArticle);
  const saveMutation = useMutation({
    mutationFn: async (values: ArticleFormValues) => {
      const coverUrl = values.file ? await uploadNewsMedia(values.file, "articles") : values.cover_url;
      return save({ data: {
        ...(values.id ? { id: values.id } : {}),
        title: values.title,
        subtitle: values.subtitle,
        slug: values.slug,
        content: values.content,
        category_id: values.category_id,
        author_name: values.author_name,
        status: values.status,
        featured: values.featured,
        headline: values.headline,
        cover_url: coverUrl,
        cover_alt: values.cover_alt,
        video_url: values.video_url,
        seo_title: values.seo_title,
        seo_description: values.seo_description,
        keywords: values.keywords,
        correction_note: values.correction_note,
        published_at: values.published_at,
        scheduled_for: values.scheduled_for,
      } });
    },
    onSuccess: async () => { await refresh(); setEditing(undefined); },
  });
  const deleteMutation = useMutation({ mutationFn: remove, onSuccess: refresh });

  return (
    <section>
      <SectionHeader
        title="Notícias"
        description="Crie, edite, revise, agende e publique reportagens. Cada alteração editorial fica registrada no histórico."
        action={<Button type="button" onClick={() => setEditing(null)}><Plus />Nova notícia</Button>}
      />
      {data.articles.length === 0 ? <EmptyState>Nenhuma notícia cadastrada. Crie a primeira reportagem da redação.</EmptyState> : (
        <div className="mt-6 space-y-3">
          {data.articles.map((article) => (
            <article key={article.id} className="grid gap-4 border p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold">{article.title}</h3>
                  <StatusBadge tone={article.status === "published" ? "success" : article.status === "review" ? "warning" : "neutral"}>{articleStatusLabels[article.status] ?? article.status}</StatusBadge>
                  {article.headline && <StatusBadge tone="danger">Manchete</StatusBadge>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{article.category?.name ?? "Sem editoria"} · {article.author_name} · {formatAdminDate(article.created_at)}</p>
                <p className="mt-1 break-all text-xs text-muted-foreground">/{article.slug}</p>
              </div>
              <div className="flex items-start gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(article)}><Pencil />Editar</Button>
                {data.permissions.admin && <AlertDialog>
                  <AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${article.title}`}><Trash2 /></Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Excluir esta notícia?</AlertDialogTitle><AlertDialogDescription>O conteúdo será removido do portal. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: article.id } })}>Excluir</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>}
              </div>
            </article>
          ))}
        </div>
      )}
      <FormError error={saveMutation.error || deleteMutation.error} />
      {data.revisions.length > 0 && <details className="mt-8 border p-4">
        <summary className="cursor-pointer font-semibold">Histórico editorial recente</summary>
        <div className="mt-4 space-y-3">
          {data.revisions.slice(0, 20).map((revision) => {
            const article = data.articles.find((item) => item.id === revision.article_id);
            return <div key={revision.id} className="border-b pb-3 text-sm last:border-0">
              <p className="font-semibold">{article?.title ?? "Notícia removida ou fora da lista"}</p>
              <p className="mt-1 text-muted-foreground">{revision.change_summary} · {formatAdminDate(revision.created_at)}</p>
            </div>;
          })}
        </div>
      </details>}
      <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Editar notícia" : "Nova notícia"}</DialogTitle><DialogDescription>Preencha o conteúdo editorial e os dados de compartilhamento.</DialogDescription></DialogHeader>
          {editing !== undefined && <ArticleForm key={editing?.id ?? "new"} article={editing} categories={data.categories} canPublish={data.permissions.canPublish} pending={saveMutation.isPending} error={saveMutation.error} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate(values)} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ArticleForm({ article, categories, canPublish, pending, error, onCancel, onSave }: {
  article: AdminArticle | null;
  categories: Category[];
  canPublish: boolean;
  pending: boolean;
  error: unknown;
  onCancel: () => void;
  onSave: (values: ArticleFormValues) => void;
}) {
  const [title, setTitle] = useState(article?.title ?? "");
  const [subtitle, setSubtitle] = useState(article?.subtitle ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(article?.category_id ?? null);
  const [authorName, setAuthorName] = useState(article?.author_name ?? "");
  const [status, setStatus] = useState<AdminArticle["status"]>(article?.status ?? "draft");
  const [featured, setFeatured] = useState(article?.featured ?? false);
  const [headline, setHeadline] = useState(article?.headline ?? false);
  const [coverUrl, setCoverUrl] = useState(article?.cover_url ?? "");
  const [coverAlt, setCoverAlt] = useState(article?.cover_alt ?? "");
  const [videoUrl, setVideoUrl] = useState(article?.video_url ?? "");
  const [seoTitle, setSeoTitle] = useState(article?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(article?.seo_description ?? "");
  const [keywords, setKeywords] = useState(article?.keywords.join(", ") ?? "");
  const [correctionNote, setCorrectionNote] = useState(article?.correction_note ?? "");
  const [publishedAt, setPublishedAt] = useState(toDateTimeLocal(article?.published_at ?? null));
  const [scheduledFor, setScheduledFor] = useState(toDateTimeLocal(article?.scheduled_for ?? null));
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!canPublish && !["draft", "review"].includes(status)) {
      setFormError("Jornalistas podem salvar apenas rascunhos ou enviar para revisão.");
      return;
    }
    if (status === "scheduled" && !scheduledFor) {
      setFormError("Informe a data e o horário do agendamento.");
      return;
    }
    onSave({
      ...(article ? { id: article.id } : {}),
      title,
      subtitle,
      slug,
      content,
      category_id: categoryId,
      author_name: authorName,
      status,
      featured,
      headline,
      cover_url: coverUrl,
      cover_alt: coverAlt,
      video_url: videoUrl,
      seo_title: seoTitle,
      seo_description: seoDescription,
      keywords: keywords.split(",").map((item) => item.trim()).filter(Boolean),
      correction_note: correctionNote,
      published_at: toIso(publishedAt),
      scheduled_for: toIso(scheduledFor),
      file,
    });
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="article-title">Título</Label><Input id="article-title" required value={title} onChange={(event) => { setTitle(event.target.value); if (!article) setSlug(slugify(event.target.value)); }} /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="article-subtitle">Subtítulo</Label><Textarea id="article-subtitle" value={subtitle} onChange={(event) => setSubtitle(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="article-slug">URL amigável</Label><Input id="article-slug" required pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></div>
        <div className="space-y-2"><Label>Editoria</Label><Select value={categoryId ?? "none"} onValueChange={(value) => setCategoryId(value === "none" ? null : value)}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent><SelectItem value="none">Sem editoria</SelectItem>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="article-author">Nome público do autor</Label><Input id="article-author" required value={authorName} onChange={(event) => setAuthorName(event.target.value)} /></div>
        <div className="space-y-2"><Label>Situação</Label><Select value={status} onValueChange={(value) => setStatus(value as AdminArticle["status"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(articleStatusLabels).map(([value, label]) => <SelectItem key={value} value={value} disabled={!canPublish && !["draft", "review"].includes(value)}>{label}</SelectItem>)}</SelectContent></Select></div>
      </div>
      <div className="space-y-2"><Label htmlFor="article-content">Conteúdo da reportagem</Label><Textarea id="article-content" required className="min-h-64" value={content} onChange={(event) => setContent(event.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="article-cover">Imagem de capa — URL</Label><Input id="article-cover" type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} placeholder="https://... ou deixe vazio para enviar arquivo" /><Input aria-label="Arquivo da imagem de capa" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-auto py-2" /></div>
        <div className="space-y-2"><Label htmlFor="article-cover-alt">Texto alternativo da capa</Label><Input id="article-cover-alt" value={coverAlt} onChange={(event) => setCoverAlt(event.target.value)} /><Label htmlFor="article-video" className="mt-4 block">Vídeo — URL</Label><Input id="article-video" type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} /></div>
      </div>
      <div className="grid gap-4 border-y py-5 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="article-seo-title">Título SEO</Label><Input id="article-seo-title" value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="article-keywords">Palavras-chave, separadas por vírgula</Label><Input id="article-keywords" value={keywords} onChange={(event) => setKeywords(event.target.value)} /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="article-seo-description">Descrição SEO</Label><Textarea id="article-seo-description" value={seoDescription} onChange={(event) => setSeoDescription(event.target.value)} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="article-published">Data de publicação</Label><Input id="article-published" type="datetime-local" value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="article-scheduled">Agendar para</Label><Input id="article-scheduled" type="datetime-local" value={scheduledFor} onChange={(event) => setScheduledFor(event.target.value)} /></div>
      </div>
      <div className="space-y-2"><Label htmlFor="article-correction">Nota de correção ou atualização</Label><Textarea id="article-correction" value={correctionNote} onChange={(event) => setCorrectionNote(event.target.value)} placeholder="Preencha somente quando a reportagem tiver sido corrigida ou atualizada." /></div>
      <div className="flex flex-wrap gap-6"><div className="flex items-center gap-2"><Switch id="article-featured" checked={featured} onCheckedChange={setFeatured} /><Label htmlFor="article-featured">Destaque</Label></div><div className="flex items-center gap-2"><Switch id="article-headline" checked={headline} onCheckedChange={setHeadline} /><Label htmlFor="article-headline">Manchete</Label></div></div>
      {(formError || error) && <p role="alert" className="text-sm text-destructive">{formError || (error instanceof Error ? error.message : "Não foi possível salvar.")}</p>}
      <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancelar</Button><Button type="submit" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar notícia</Button></div>
    </form>
  );
}

export function AdminHeadlines({ data }: { data: AdminWorkspace }) {
  const mutation = useMutation({ mutationFn: useServerFn(setArticleFlag), onSuccess: useAdminRefresh() });
  return (
    <section>
      <SectionHeader title="Manchetes" description="Escolha as reportagens que terão destaque e manchete na página inicial." />
      {data.articles.length === 0 ? <EmptyState>Nenhuma notícia disponível para seleção.</EmptyState> : <div className="mt-6 space-y-3">{data.articles.map((article) => <div key={article.id} className="flex flex-wrap items-center gap-4 border p-4">
        <div className="min-w-0 flex-1"><p className="font-semibold">{article.title}</p><p className="mt-1 text-xs text-muted-foreground">{articleStatusLabels[article.status]} · {article.category?.name ?? "Sem editoria"}</p></div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={article.featured} onCheckedChange={(value) => mutation.mutate({ data: { id: article.id, field: "featured", value } })} />Destaque</label>
        <label className="flex items-center gap-2 text-sm"><Switch checked={article.headline} onCheckedChange={(value) => mutation.mutate({ data: { id: article.id, field: "headline", value } })} />Manchete</label>
      </div>)}</div>}
      <FormError error={mutation.error} />
    </section>
  );
}

export function AdminCategories({ data, kind }: { data: AdminWorkspace; kind: "editorial" | "city" }) {
  const [editing, setEditing] = useState<Category | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const saveMutation = useMutation({ mutationFn: useServerFn(saveCategory), onSuccess: async () => { await refresh(); setEditing(undefined); } });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteCategory), onSuccess: refresh });
  const categories = data.categories.filter((category) => category.kind === kind);
  const title = kind === "city" ? "Cidades e seleções" : "Editorias";
  return (
    <section>
      <SectionHeader title={title} description="Cadastre, organize e controle a visibilidade das seções públicas." action={<Button type="button" onClick={() => setEditing(null)}><Plus />Novo</Button>} />
      {categories.length === 0 ? <EmptyState>Nenhum item cadastrado.</EmptyState> : <div className="mt-6 space-y-3">{categories.map((category) => <div key={category.id} className="flex flex-wrap items-center gap-3 border p-4">
        <div className="min-w-0 flex-1"><p className="font-semibold">{category.name}</p><p className="text-xs text-muted-foreground">/{category.slug} · Ordem {category.position}</p></div>
        <StatusBadge tone={category.visible ? "success" : "neutral"}>{category.visible ? "Visível" : "Oculta"}</StatusBadge>
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(category)}><Pencil />Editar</Button>
        <AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${category.name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir {category.name}?</AlertDialogTitle><AlertDialogDescription>Notícias associadas podem impedir a exclusão.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: category.id } })}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      </div>)}</div>}
      <FormError error={saveMutation.error || deleteMutation.error} />
      <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}><DialogContent>{editing !== undefined && <><DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} — {title}</DialogTitle><DialogDescription>Use uma URL curta, sem espaços ou acentos.</DialogDescription></DialogHeader><CategoryForm category={editing} kind={kind} pending={saveMutation.isPending} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate({ data: values })} /></>}</DialogContent></Dialog>
    </section>
  );
}

function CategoryForm({ category, kind, pending, onCancel, onSave }: { category: Category | null; kind: "editorial" | "city"; pending: boolean; onCancel: () => void; onSave: (values: { id?: string; name: string; slug: string; kind: "editorial" | "city"; position: number; visible: boolean }) => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [position, setPosition] = useState(String(category?.position ?? 0));
  const [visible, setVisible] = useState(category?.visible ?? true);
  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ ...(category ? { id: category.id } : {}), name, slug, kind, position: Number.parseInt(position, 10) || 0, visible }); }}>
    <div className="space-y-2"><Label htmlFor="category-name">Nome</Label><Input id="category-name" required value={name} onChange={(event) => { setName(event.target.value); if (!category) setSlug(slugify(event.target.value)); }} /></div>
    <div className="space-y-2"><Label htmlFor="category-slug">URL</Label><Input id="category-slug" required pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></div>
    <div className="space-y-2"><Label htmlFor="category-position">Ordem</Label><Input id="category-position" type="number" min={0} value={position} onChange={(event) => setPosition(event.target.value)} /></div>
    <div className="flex items-center gap-2"><Switch id="category-visible" checked={visible} onCheckedChange={setVisible} /><Label htmlFor="category-visible">Visível no portal</Label></div>
    <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar</Button></div>
  </form>;
}

export function AdminJournalists({ data }: { data: AdminWorkspace }) {
  const [editing, setEditing] = useState<AdminJournalist | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const save = useServerFn(saveJournalist);
  const saveMutation = useMutation({
    mutationFn: async (values: JournalistFormValues) => {
      const photo = values.file ? await uploadNewsMedia(values.file, "journalists") : values.photo_url;
      return save({ data: { ...(values.id ? { id: values.id } : {}), full_name: values.full_name, photo_url: photo, job_title: values.job_title, biography: values.biography, email: values.email, beats: values.beats, active: values.active, public_author: values.public_author } });
    },
    onSuccess: async () => { await refresh(); setEditing(undefined); },
  });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteJournalist), onSuccess: refresh });
  return <section>
    <SectionHeader title="Gestão de Jornalistas" description="Cadastre profissionais, editorias de atuação e autorização para assinatura pública." action={<Button type="button" onClick={() => setEditing(null)}><Plus />Novo jornalista</Button>} />
    {data.journalists.length === 0 ? <EmptyState>Nenhum jornalista cadastrado.</EmptyState> : <div className="mt-6 space-y-3">{data.journalists.map((journalist) => <article key={journalist.id} className="flex flex-wrap items-center gap-4 border p-4">
      {journalist.resolved_photo_url && <img src={journalist.resolved_photo_url} alt="" className="size-16 rounded-full object-cover" />}
      <div className="min-w-0 flex-1"><h3 className="font-display text-2xl font-bold">{journalist.full_name}</h3><p className="text-sm text-muted-foreground">{journalist.job_title} · {journalist.email}</p><p className="mt-1 text-xs text-muted-foreground">{journalist.beats.join(", ") || "Sem editorias atribuídas"}</p></div>
      <StatusBadge tone={journalist.active ? "success" : "neutral"}>{journalist.active ? "Ativo" : "Inativo"}</StatusBadge>
      <Button type="button" variant="outline" size="sm" onClick={() => setEditing(journalist)}><Pencil />Editar</Button>
      <AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${journalist.full_name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir este jornalista?</AlertDialogTitle><AlertDialogDescription>O cadastro profissional será removido.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: journalist.id } })}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </article>)}</div>}
    <FormError error={saveMutation.error || deleteMutation.error} />
    <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">{editing !== undefined && <><DialogHeader><DialogTitle>{editing ? "Editar jornalista" : "Novo jornalista"}</DialogTitle><DialogDescription>Os dados de contato ficam restritos à administração.</DialogDescription></DialogHeader><JournalistForm journalist={editing} categories={data.categories} pending={saveMutation.isPending} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate(values)} /></>}</DialogContent></Dialog>
  </section>;
}

type JournalistFormValues = { id?: string; full_name: string; photo_url: string; job_title: string; biography: string; email: string; beats: string[]; active: boolean; public_author: boolean; file: File | null };

function JournalistForm({ journalist, categories, pending, onCancel, onSave }: { journalist: AdminJournalist | null; categories: Category[]; pending: boolean; onCancel: () => void; onSave: (values: JournalistFormValues) => void }) {
  const [fullName, setFullName] = useState(journalist?.full_name ?? "");
  const [photoUrl, setPhotoUrl] = useState(journalist?.photo_url ?? "");
  const [jobTitle, setJobTitle] = useState(journalist?.job_title ?? "");
  const [biography, setBiography] = useState(journalist?.biography ?? "");
  const [email, setEmail] = useState(journalist?.email ?? "");
  const [beats, setBeats] = useState<string[]>(journalist?.beats ?? []);
  const [active, setActive] = useState(journalist?.active ?? true);
  const [publicAuthor, setPublicAuthor] = useState(journalist?.public_author ?? false);
  const [file, setFile] = useState<File | null>(null);
  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ ...(journalist ? { id: journalist.id } : {}), full_name: fullName, photo_url: photoUrl, job_title: jobTitle, biography, email, beats, active, public_author: publicAuthor, file }); }}>
    <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="journalist-name">Nome completo</Label><Input id="journalist-name" required value={fullName} onChange={(event) => setFullName(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="journalist-title">Cargo</Label><Input id="journalist-title" required value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></div></div>
    <div className="space-y-2"><Label htmlFor="journalist-email">E-mail</Label><Input id="journalist-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
    <div className="space-y-2"><Label htmlFor="journalist-photo">Fotografia — URL</Label><Input id="journalist-photo" type="url" value={photoUrl} onChange={(event) => setPhotoUrl(event.target.value)} /><Input aria-label="Arquivo da fotografia do jornalista" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-auto py-2" /></div>
    <div className="space-y-2"><Label htmlFor="journalist-bio">Biografia</Label><Textarea id="journalist-bio" value={biography} onChange={(event) => setBiography(event.target.value)} /></div>
    <div className="space-y-2"><Label>Editorias de atuação</Label><div className="grid gap-2 sm:grid-cols-2">{categories.map((category) => <label key={category.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={beats.includes(category.name)} onChange={(event) => setBeats((current) => event.target.checked ? [...current, category.name] : current.filter((item) => item !== category.name))} />{category.name}</label>)}</div></div>
    <div className="flex flex-wrap gap-6"><div className="flex items-center gap-2"><Switch id="journalist-active" checked={active} onCheckedChange={setActive} /><Label htmlFor="journalist-active">Cadastro ativo</Label></div><div className="flex items-center gap-2"><Switch id="journalist-public" checked={publicAuthor} onCheckedChange={setPublicAuthor} /><Label htmlFor="journalist-public">Autor público</Label></div></div>
    <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar</Button></div>
  </form>;
}

export function AdminSeo({ data }: { data: AdminWorkspace }) {
  return <section>
    <SectionHeader title="SEO e Google Notícias" description="Confira os metadados editoriais. O Google decide a indexação e a elegibilidade; o portal não promete aprovação automática." action={<Link to="/admin" search={{ section: "news" }} className="bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Editar notícias</Link>} />
    <div className="mt-6 space-y-3">{data.articles.length === 0 ? <EmptyState>Nenhuma notícia para analisar.</EmptyState> : data.articles.map((article) => {
      const complete = Boolean(article.seo_title && article.seo_description && article.slug && article.cover_alt);
      return <div key={article.id} className="flex flex-wrap items-center gap-3 border p-4"><div className="min-w-0 flex-1"><p className="font-semibold">{article.title}</p><p className="mt-1 text-xs text-muted-foreground">{article.seo_title || "Título SEO não preenchido"} · {article.keywords.length} palavras-chave</p></div><StatusBadge tone={complete ? "success" : "warning"}>{complete ? "Dados completos" : "Revisar metadados"}</StatusBadge></div>;
    })}</div>
    <div className="mt-8 border bg-secondary p-5 text-sm leading-relaxed"><p className="font-semibold">Compartilhamento e descoberta</p><p className="mt-2 text-muted-foreground">Título, descrição, palavras-chave, URL amigável e texto alternativo são editados em cada notícia. As páginas públicas já usam metadados próprios; a indexação depende dos mecanismos de busca.</p></div>
  </section>;
}
