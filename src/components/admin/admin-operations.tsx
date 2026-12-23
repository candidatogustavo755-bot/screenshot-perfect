import { useState } from "react";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { LoaderCircle, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { deleteComment, deleteInstitutionalPage, deleteMediaItem, deleteNavigationItem, deleteTeamMember, saveInstitutionalPage, saveNavigationItem, saveTeamMember, updateComment, updateCorrection, updateSubmission, convertSubmission } from "@/lib/admin.functions";
import { adminMediaQueryOptions } from "@/lib/admin.queries";
import type { AdminComment, AdminCorrection, AdminSubmission, AdminTeam, AdminWorkspace } from "@/lib/admin.types";
import type { InstitutionalPages, NavigationItems } from "./admin-operation.types";
import { formatAdminDate, submissionStatusLabels } from "@/lib/admin.shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EmptyState, FormError, SectionHeader, StatusBadge, formatBytes, uploadNewsMedia, useAdminRefresh } from "./admin-ui";

export function AdminSubmissions({ data }: { data: AdminWorkspace }) {
  const refresh = useAdminRefresh();
  const updateMutation = useMutation({ mutationFn: useServerFn(updateSubmission), onSuccess: refresh });
  const convertMutation = useMutation({ mutationFn: useServerFn(convertSubmission), onSuccess: refresh });
  return <section>
    <SectionHeader title="Envie sua Matéria" description="Analise o material recebido, solicite informações, aprove ou recuse. A conversão sempre cria um rascunho, nunca uma publicação automática." />
    {data.submissions.length === 0 ? <EmptyState>Nenhuma submissão recebida até o momento.</EmptyState> : <div className="mt-6 space-y-4">{data.submissions.map((submission) => <SubmissionRow key={submission.id} submission={submission} files={data.submissionFiles.filter((file) => file.submission_id === submission.id)} pending={updateMutation.isPending || convertMutation.isPending} onSave={(values) => updateMutation.mutate({ data: values })} onConvert={() => convertMutation.mutate({ data: { id: submission.id } })} />)}</div>}
    <FormError error={updateMutation.error || convertMutation.error} />
  </section>;
}

function SubmissionRow({ submission, files, pending, onSave, onConvert }: { submission: AdminSubmission; files: AdminWorkspace["submissionFiles"]; pending: boolean; onSave: (values: { id: string; status: AdminSubmission["status"]; reviewer_notes: string }) => void; onConvert: () => void }) {
  const [status, setStatus] = useState<AdminSubmission["status"]>(submission.status);
  const [notes, setNotes] = useState(submission.reviewer_notes);
  return <article className="border p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">{submission.title}</h3><p className="mt-1 text-sm text-muted-foreground">{submission.full_name} · {submission.email} · {submission.phone}</p><p className="mt-1 text-xs text-muted-foreground">{submission.category} · {submission.city} · {submission.location} · {submission.event_date}</p></div><StatusBadge tone={submission.status === "approved" ? "success" : submission.status === "rejected" ? "danger" : "warning"}>{submissionStatusLabels[submission.status] ?? submission.status}</StatusBadge></div>
    <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{submission.description}</p>
    {files.length > 0 && <div className="mt-4 flex flex-wrap gap-3">{files.map((file) => file.resolved_url ? <a key={file.id} href={file.resolved_url} target="_blank" rel="noreferrer" className="text-sm text-primary underline">{file.original_name} ({formatBytes(file.size_bytes)})</a> : <span key={file.id} className="text-sm text-muted-foreground">{file.original_name}</span>)}</div>}
    <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-[220px_minmax(0,1fr)]"><div className="space-y-2"><Label>Situação</Label><Select value={status} onValueChange={(value) => setStatus(value as AdminSubmission["status"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(submissionStatusLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor={`submission-notes-${submission.id}`}>Notas da redação</Label><Textarea id={`submission-notes-${submission.id}`} value={notes} onChange={(event) => setNotes(event.target.value)} /></div></div>
    <div className="mt-4 flex flex-wrap justify-end gap-3">{submission.converted_article_id ? <Link to="/admin" search={{ section: "news" }} className="mr-auto text-sm text-primary underline">Rascunho vinculado</Link> : <Button type="button" variant="outline" disabled={pending || submission.status !== "approved"} onClick={onConvert}>Converter em rascunho</Button>}<Button type="button" disabled={pending} onClick={() => onSave({ id: submission.id, status, reviewer_notes: notes })}>Salvar análise</Button></div>
  </article>;
}

export function AdminCorrections({ data }: { data: AdminWorkspace }) {
  const refresh = useAdminRefresh();
  const mutation = useMutation({ mutationFn: useServerFn(updateCorrection), onSuccess: refresh });
  return <section><SectionHeader title="Correções dos leitores" description="Analise e responda solicitações sem alterar automaticamente o conteúdo das reportagens." />
    {data.corrections.length === 0 ? <EmptyState>Nenhuma solicitação de correção recebida.</EmptyState> : <div className="mt-6 space-y-4">{data.corrections.map((correction) => <CorrectionRow key={correction.id} correction={correction} articleTitle={data.articles.find((article) => article.id === correction.article_id)?.title} pending={mutation.isPending} onSave={(values) => mutation.mutate({ data: values })} />)}</div>}
    <FormError error={mutation.error} />
  </section>;
}

function CorrectionRow({ correction, articleTitle, pending, onSave }: { correction: AdminCorrection; articleTitle?: string; pending: boolean; onSave: (values: { id: string; status: string; response: string }) => void }) {
  const [status, setStatus] = useState(correction.status);
  const [response, setResponse] = useState(correction.response);
  return <article className="border p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{articleTitle ?? "Solicitação geral"}</h3><p className="mt-1 text-xs text-muted-foreground">{correction.name || "Leitor não identificado"} · {correction.contact || "Sem contato"} · {formatAdminDate(correction.created_at)}</p></div><StatusBadge>{correction.status}</StatusBadge></div><p className="mt-4 whitespace-pre-wrap text-sm">{correction.description}</p>{correction.complementary_info && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{correction.complementary_info}</p>}<div className="mt-4 grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]"><div className="space-y-2"><Label>Situação</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="new">Nova</SelectItem><SelectItem value="in_review">Em análise</SelectItem><SelectItem value="answered">Respondida</SelectItem><SelectItem value="archived">Arquivada</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor={`correction-response-${correction.id}`}>Resposta da redação</Label><Textarea id={`correction-response-${correction.id}`} value={response} onChange={(event) => setResponse(event.target.value)} /></div></div><div className="mt-4 flex justify-end"><Button type="button" disabled={pending} onClick={() => onSave({ id: correction.id, status, response })}>Salvar resposta</Button></div></article>;
}

export function AdminComments({ data }: { data: AdminWorkspace }) {
  const refresh = useAdminRefresh();
  const updateMutation = useMutation({ mutationFn: useServerFn(updateComment), onSuccess: refresh });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteComment), onSuccess: refresh });
  return <section><SectionHeader title="Moderação de comentários" description="Aprove, recuse, marque spam ou remova comentários. Nenhum comentário é publicado automaticamente por este painel." />
    {data.comments.length === 0 ? <EmptyState>Nenhum comentário para moderar.</EmptyState> : <div className="mt-6 space-y-3">{data.comments.map((comment) => <div key={comment.id} className="border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{comment.name}</p><p className="text-xs text-muted-foreground">{data.articles.find((article) => article.id === comment.article_id)?.title ?? "Notícia"} · {formatAdminDate(comment.created_at)}</p></div><StatusBadge tone={comment.status === "approved" ? "success" : comment.status === "spam" ? "danger" : "warning"}>{comment.status}</StatusBadge></div><p className="mt-3 text-sm">{comment.content}</p><div className="mt-4 flex flex-wrap items-center gap-3"><Select value={comment.status} onValueChange={(value) => updateMutation.mutate({ data: { id: comment.id, status: value as AdminComment["status"] } })}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pendente</SelectItem><SelectItem value="approved">Aprovado</SelectItem><SelectItem value="rejected">Recusado</SelectItem><SelectItem value="spam">Spam</SelectItem></SelectContent></Select>{data.permissions.admin && <Button type="button" variant="ghost" size="sm" onClick={() => deleteMutation.mutate({ data: { id: comment.id } })}><Trash2 />Excluir</Button>}</div></div>)}</div>}
    <FormError error={updateMutation.error || deleteMutation.error} />
  </section>;
}

export function AdminTeams({ data }: { data: AdminWorkspace }) {
  const [editing, setEditing] = useState<AdminTeam | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const save = useServerFn(saveTeamMember);
  const saveMutation = useMutation({ mutationFn: async (values: TeamFormValues) => { const photo = values.file ? await uploadNewsMedia(values.file, "teams") : values.photo_url; return save({ data: { ...(values.id ? { id: values.id } : {}), name: values.name, role: values.role, bio: values.bio, photo_url: photo, profile_url: values.profile_url, active: values.active, position: values.position } }); }, onSuccess: async () => { await refresh(); setEditing(undefined); } });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteTeamMember), onSuccess: refresh });
  return <section><SectionHeader title="Equipes" description="Gerencie os integrantes públicos da equipe do Jornal Popular." action={<Button type="button" onClick={() => setEditing(null)}><Plus />Novo membro</Button>} />
    {data.teams.length === 0 ? <EmptyState>Nenhum membro cadastrado.</EmptyState> : <div className="mt-6 space-y-3">{data.teams.map((member) => <article key={member.id} className="flex flex-wrap items-center gap-4 border p-4">{member.resolved_photo_url && <img src={member.resolved_photo_url} alt="" className="size-16 rounded-full object-cover" />}<div className="min-w-0 flex-1"><h3 className="font-display text-2xl font-bold">{member.name}</h3><p className="text-sm text-muted-foreground">{member.role} · Ordem {member.position}</p></div><StatusBadge tone={member.active ? "success" : "neutral"}>{member.active ? "Ativo" : "Inativo"}</StatusBadge><Button type="button" variant="outline" size="sm" onClick={() => setEditing(member)}><Pencil />Editar</Button><AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${member.name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir este membro?</AlertDialogTitle><AlertDialogDescription>O perfil deixará de aparecer na equipe pública.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: member.id } })}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></article>)}</div>}
    <FormError error={saveMutation.error || deleteMutation.error} />
    <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">{editing !== undefined && <><DialogHeader><DialogTitle>{editing ? "Editar membro" : "Novo membro"}</DialogTitle><DialogDescription>Preencha os dados públicos da equipe.</DialogDescription></DialogHeader><TeamForm member={editing} pending={saveMutation.isPending} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate(values)} /></>}</DialogContent></Dialog>
  </section>;
}

type TeamFormValues = { id?: string; name: string; role: string; bio: string; photo_url: string; profile_url: string; active: boolean; position: number; file: File | null };
function TeamForm({ member, pending, onCancel, onSave }: { member: AdminTeam | null; pending: boolean; onCancel: () => void; onSave: (values: TeamFormValues) => void }) {
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState(member?.role ?? "");
  const [bio, setBio] = useState(member?.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(member?.photo_url ?? "");
  const [profileUrl, setProfileUrl] = useState(member?.profile_url ?? "");
  const [active, setActive] = useState(member?.active ?? true);
  const [position, setPosition] = useState(String(member?.position ?? 0));
  const [file, setFile] = useState<File | null>(null);
  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ ...(member ? { id: member.id } : {}), name, role, bio, photo_url: photoUrl, profile_url: profileUrl, active, position: Number.parseInt(position, 10) || 0, file }); }}><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="team-name">Nome</Label><Input id="team-name" required value={name} onChange={(event) => setName(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="team-role">Função</Label><Input id="team-role" required value={role} onChange={(event) => setRole(event.target.value)} /></div></div><div className="space-y-2"><Label htmlFor="team-bio">Biografia</Label><Textarea id="team-bio" value={bio} onChange={(event) => setBio(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="team-photo">Fotografia — URL</Label><Input id="team-photo" type="url" value={photoUrl} onChange={(event) => setPhotoUrl(event.target.value)} /><Input aria-label="Arquivo da fotografia da equipe" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-auto py-2" /></div><div className="space-y-2"><Label htmlFor="team-profile">Link do perfil</Label><Input id="team-profile" type="url" value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} /></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="team-position">Ordem</Label><Input id="team-position" type="number" min={0} value={position} onChange={(event) => setPosition(event.target.value)} /></div><div className="flex items-end gap-2 pb-2"><Switch id="team-active" checked={active} onCheckedChange={setActive} /><Label htmlFor="team-active">Ativo</Label></div></div><div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar</Button></div></form>;
}

export function AdminPages({ data }: { data: AdminWorkspace }) {
  const [editing, setEditing] = useState<InstitutionalPages | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const saveMutation = useMutation({ mutationFn: useServerFn(saveInstitutionalPage), onSuccess: async () => { await refresh(); setEditing(undefined); } });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteInstitutionalPage), onSuccess: refresh });
  return <section><SectionHeader title="Páginas institucionais" description="Edite Termos de Uso, Política de Privacidade, Contato, Publicidade e outras páginas." action={<Button type="button" onClick={() => setEditing(null)}><Plus />Nova página</Button>} />
    {data.pages.length === 0 ? <EmptyState>Nenhuma página institucional cadastrada.</EmptyState> : <div className="mt-6 space-y-3">{data.pages.map((page) => <div key={page.id} className="flex flex-wrap items-center gap-3 border p-4"><div className="min-w-0 flex-1"><p className="font-semibold">{page.title}</p><p className="text-xs text-muted-foreground">/institucional/{page.slug}</p></div><StatusBadge tone={page.published ? "success" : "neutral"}>{page.published ? "Publicada" : "Oculta"}</StatusBadge><Button type="button" variant="outline" size="sm" onClick={() => setEditing(page)}><Pencil />Editar</Button><AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${page.title}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir esta página?</AlertDialogTitle><AlertDialogDescription>O conteúdo deixará de ficar disponível.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deleteMutation.mutate({ data: { id: page.id } })}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div>)}</div>}
    <FormError error={saveMutation.error || deleteMutation.error} />
    <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">{editing !== undefined && <><DialogHeader><DialogTitle>{editing ? "Editar página" : "Nova página"}</DialogTitle><DialogDescription>O endereço deve ser único e sem espaços.</DialogDescription></DialogHeader><PageForm page={editing} pending={saveMutation.isPending} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate({ data: values })} /></>}</DialogContent></Dialog>
  </section>;
}

function PageForm({ page, pending, onCancel, onSave }: { page: InstitutionalPages | null; pending: boolean; onCancel: () => void; onSave: (values: { id?: string; slug: string; title: string; content: string; published: boolean }) => void }) {
  const [title, setTitle] = useState(page?.title ?? "");
  const [slug, setSlug] = useState(page?.slug ?? "");
  const [content, setContent] = useState(page?.content ?? "");
  const [published, setPublished] = useState(page?.published ?? true);
  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ ...(page ? { id: page.id } : {}), title, slug, content, published }); }}><div className="space-y-2"><Label htmlFor="page-title">Título</Label><Input id="page-title" required value={title} onChange={(event) => setTitle(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="page-slug">URL</Label><Input id="page-slug" required pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="page-content">Conteúdo</Label><Textarea id="page-content" required className="min-h-64" value={content} onChange={(event) => setContent(event.target.value)} /></div><div className="flex items-center gap-2"><Switch id="page-published" checked={published} onCheckedChange={setPublished} /><Label htmlFor="page-published">Publicada</Label></div><div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={pending}>Salvar</Button></div></form>;
}

export function AdminNavigation({ data }: { data: AdminWorkspace }) {
  const [editing, setEditing] = useState<NavigationItems | null | undefined>(undefined);
  const refresh = useAdminRefresh();
  const saveMutation = useMutation({ mutationFn: useServerFn(saveNavigationItem), onSuccess: async () => { await refresh(); setEditing(undefined); } });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteNavigationItem), onSuccess: refresh });
  return <section><SectionHeader title="Menus e links" description="Configure os destinos do menu principal, das cidades e dos links institucionais." action={<Button type="button" onClick={() => setEditing(null)}><Plus />Novo item</Button>} />
    <div className="mt-6 space-y-3">{data.navigation.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 border p-4"><div className="min-w-0 flex-1"><p className="font-semibold">{item.label}</p><p className="break-all text-xs text-muted-foreground">{item.menu} · {item.destination} · Ordem {item.position}</p></div><StatusBadge tone={item.visible ? "success" : "neutral"}>{item.visible ? "Visível" : "Oculto"}</StatusBadge><Button type="button" variant="outline" size="sm" onClick={() => setEditing(item)}><Pencil />Editar</Button><Button type="button" variant="ghost" size="sm" onClick={() => deleteMutation.mutate({ data: { id: item.id } })}><Trash2 />Excluir</Button></div>)}</div>
    <FormError error={saveMutation.error || deleteMutation.error} />
    <Dialog open={editing !== undefined} onOpenChange={(open) => { if (!open) setEditing(undefined); }}><DialogContent>{editing !== undefined && <><DialogHeader><DialogTitle>{editing ? "Editar item" : "Novo item"}</DialogTitle><DialogDescription>Use um caminho interno como /editoria/politica ou um link HTTPS.</DialogDescription></DialogHeader><NavigationForm item={editing} pending={saveMutation.isPending} onCancel={() => setEditing(undefined)} onSave={(values) => saveMutation.mutate({ data: values })} /></>}</DialogContent></Dialog>
  </section>;
}

function NavigationForm({ item, pending, onCancel, onSave }: { item: NavigationItems | null; pending: boolean; onCancel: () => void; onSave: (values: { id?: string; menu: "main" | "cities" | "footer"; label: string; destination: string; position: number; visible: boolean }) => void }) {
  const [menu, setMenu] = useState<"main" | "cities" | "footer">(item?.menu === "cities" || item?.menu === "footer" ? item.menu : "main");
  const [label, setLabel] = useState(item?.label ?? "");
  const [destination, setDestination] = useState(item?.destination ?? "");
  const [position, setPosition] = useState(String(item?.position ?? 0));
  const [visible, setVisible] = useState(item?.visible ?? true);
  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ ...(item ? { id: item.id } : {}), menu, label, destination, position: Number.parseInt(position, 10) || 0, visible }); }}><div className="space-y-2"><Label>Menu</Label><Select value={menu} onValueChange={(value) => setMenu(value as "main" | "cities" | "footer")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="main">Principal</SelectItem><SelectItem value="cities">Cidades</SelectItem><SelectItem value="footer">Rodapé</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor="navigation-label">Texto</Label><Input id="navigation-label" required value={label} onChange={(event) => setLabel(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="navigation-destination">Destino</Label><Input id="navigation-destination" required value={destination} onChange={(event) => setDestination(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="navigation-position">Ordem</Label><Input id="navigation-position" type="number" min={0} value={position} onChange={(event) => setPosition(event.target.value)} /></div><div className="flex items-center gap-2"><Switch id="navigation-visible" checked={visible} onCheckedChange={setVisible} /><Label htmlFor="navigation-visible">Visível</Label></div><div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={pending}>Salvar</Button></div></form>;
}

export function AdminMedia() {
  const { data } = useSuspenseQuery(adminMediaQueryOptions());
  const [file, setFile] = useState<File | null>(null);
  const refresh = useAdminRefresh();
  const uploadMutation = useMutation({ mutationFn: async (selected: File) => uploadNewsMedia(selected, "media"), onSuccess: async () => { setFile(null); await refresh(); } });
  const deleteMutation = useMutation({ mutationFn: useServerFn(deleteMediaItem), onSuccess: refresh });
  return <section><SectionHeader title="Biblioteca de imagens" description="Envie e organize imagens reutilizáveis do portal. Os arquivos ficam no armazenamento protegido do Jornal Popular." />
    <div className="mt-6 flex flex-wrap items-end gap-3 border p-4"><div className="space-y-2"><Label htmlFor="media-file">Nova imagem</Label><Input id="media-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-auto py-2" /></div><Button type="button" disabled={!file || uploadMutation.isPending} onClick={() => file && uploadMutation.mutate(file)}>{uploadMutation.isPending ? <LoaderCircle className="animate-spin" /> : <Upload />}Enviar imagem</Button></div>
    <FormError error={uploadMutation.error || deleteMutation.error} />
    {data.items.length === 0 ? <EmptyState>Nenhuma imagem na biblioteca. Envie a primeira para reutilizar nas notícias.</EmptyState> : <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((item) => <article key={item.path} className="border p-3">{item.url ? <img src={item.url} alt={item.name} className="aspect-video w-full object-contain" /> : <div className="aspect-video bg-secondary" />}<p className="mt-3 truncate text-sm font-semibold" title={item.name}>{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(item.size)}</p><div className="mt-3 flex items-center justify-between gap-2"><code className="truncate text-xs">storage://news-media/{item.path}</code><Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${item.name}`} onClick={() => deleteMutation.mutate({ data: { path: item.path } })}><Trash2 /></Button></div></article>)}</div>}
  </section>;
}
