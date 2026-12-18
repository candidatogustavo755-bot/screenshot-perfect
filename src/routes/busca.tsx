import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Search } from "lucide-react";
import { searchArticles } from "@/lib/portal.functions";
import { ArticleCard } from "@/components/article-card";

export const Route = createFileRoute("/busca")({
  validateSearch: z.object({ q: z.string().default("").catch(""), category: z.string().default("").catch(""), author: z.string().default("").catch(""), date: z.string().default("").catch("") }),
  loaderDeps: ({ search }) => ({ q: search.q.slice(0,120), category: search.category.slice(0,160), author: search.author.slice(0,120), date: /^\d{4}-\d{2}-\d{2}$/.test(search.date) ? search.date : "" }),
  loader: ({ deps }) => searchArticles({ data: deps }),
  head: () => ({ meta: [{ title: "Busca de notícias | Jornal Popular" },{ name: "description", content: "Encontre notícias reais por assunto, cidade, editoria, autor e data." },{ property: "og:title", content: "Busca | Jornal Popular" },{ property: "og:description", content: "Pesquise as reportagens do Jornal Popular." },{ property: "og:type", content: "website" },{ name: "twitter:card", content: "summary" },{ name: "robots", content: "noindex" }] }),
  component: SearchPage,
  errorComponent: () => <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível realizar a busca</h1><p className="mt-4">Tente novamente mais tarde.</p></main>,
  notFoundComponent: () => <main className="container-editorial py-16">Busca não encontrada.</main>,
});
function SearchPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <main className="container-editorial py-10"><p className="text-xs font-bold uppercase tracking-wider text-primary">Encontre a informação</p><h1 className="mt-2 font-display text-5xl font-bold">Busca de notícias</h1><form key={JSON.stringify(search)} className="mt-8 space-y-4 border-y py-6" onSubmit={(event) => {
    event.preventDefault(); const fields = new FormData(event.currentTarget);
    void navigate({ search: { q: String(fields.get("q") || ""), category: String(fields.get("category") || ""), author: String(fields.get("author") || ""), date: String(fields.get("date") || "") } });
  }}><label htmlFor="search-q" className="block text-sm font-semibold">Assunto, título ou palavra-chave</label><div className="flex gap-3"><input id="search-q" name="q" defaultValue={search.q} maxLength={120} placeholder="O que você está procurando?" className="min-w-0 flex-1 border bg-background p-3" /><button className="flex items-center gap-2 bg-primary px-5 text-sm font-bold text-primary-foreground" type="submit"><Search className="size-4" />Buscar</button></div><div className="grid gap-4 sm:grid-cols-3"><label className="text-xs font-semibold">Editoria ou cidade<select name="category" defaultValue={search.category} className="mt-2 block w-full border bg-background p-3"><option value="">Todas</option>{data.categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</select></label><label className="text-xs font-semibold">Autor<input name="author" defaultValue={search.author} maxLength={120} className="mt-2 block w-full border bg-background p-3" /></label><label className="text-xs font-semibold">Data<input name="date" type="date" defaultValue={search.date} className="mt-2 block w-full border bg-background p-3" /></label></div><Link to="/busca" search={{ q:"", category:"", author:"", date:"" }} className="inline-block text-xs text-primary underline">Limpar filtros</Link></form><h2 className="mt-8 font-display text-2xl font-bold">Resultados</h2>{data.articles.length ? <div className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{data.articles.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <p className="py-12 font-serif text-xl text-muted-foreground">Nenhuma reportagem encontrada para esta busca.</p>}</main>;
}
