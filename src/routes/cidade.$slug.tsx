import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArticleCard } from "@/components/article-card";
import { BannerSlot } from "@/components/banner-slot";
import { getCategoryData } from "@/lib/portal.functions";

export const Route = createFileRoute("/cidade/$slug")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]{1,160}$/.test(params.slug)) throw notFound();
    const result = await getCategoryData({ data: { slug: params.slug, kind: "city" } });
    if (!result) throw notFound();
    return result;
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.category.name || "Cidade"} | Jornal Popular` },
    { name: "description", content: `Notícias de ${loaderData?.category.name || "cidades"} no Jornal Popular.` },
    { property: "og:title", content: `${loaderData?.category.name || "Cidade"} | Jornal Popular` },
    { property: "og:description", content: "Acompanhe as reportagens locais do Jornal Popular." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
  ] }),
  component: CityPage,
  notFoundComponent: () => <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Cidade não encontrada</h1><Link to="/" className="mt-6 block text-primary">Voltar para a página inicial</Link></main>,
  errorComponent: () => <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar as notícias da cidade</h1><p className="mt-4">Tente novamente mais tarde.</p></main>,
});
function CityPage() {
  const { category, articles, banners } = Route.useLoaderData();
  return <main className="container-editorial py-10"><nav aria-label="Navegação estrutural" className="text-sm text-muted-foreground"><Link to="/">Início</Link> / Cidades / {category.name}</nav><p className="mt-8 text-xs font-bold uppercase tracking-widest text-primary">Jornalismo local</p><h1 className="mt-2 font-display text-5xl font-bold">{category.name}</h1><BannerSlot banners={banners.top} placement="top" />{articles.length ? <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{articles.map((article, i) => <ArticleCard key={article.id} article={article} priority={i === 0} />)}</div> : <p className="my-12 border-y py-10 font-serif text-xl text-muted-foreground">Ainda não há reportagens publicadas para esta cidade.</p>}<BannerSlot banners={banners.bottom} placement="bottom" /></main>;
}
