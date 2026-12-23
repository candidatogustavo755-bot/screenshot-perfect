import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArticleCard } from "@/components/article-card";
import { BannerSlot } from "@/components/banner-slot";
import { getCategoryData } from "@/lib/portal.functions";

export const Route = createFileRoute("/editoria/$slug")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]{1,160}$/.test(params.slug)) throw notFound();
    const result = await getCategoryData({ data: { slug: params.slug, kind: "editorial" } });
    if (!result) throw notFound();
    return result;
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.category.name || "Editoria"} | Jornal Popular`;
    const description = loaderData
      ? `Reportagens de ${loaderData.category.name} publicadas pelo Jornal Popular.`
      : "Editorias do Jornal Popular.";
    return { meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
    ] };
  },
  component: CategoryPage,
  notFoundComponent: CategoryNotFound,
  errorComponent: CategoryError,
});

function CategoryPage() {
  const { category, articles, banners } = Route.useLoaderData();
  return (
    <main className="container-editorial py-10">
      <nav aria-label="Navegação estrutural" className="text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">Início</Link> / {category.name}
      </nav>
      <h1 className="mt-6 font-display text-4xl font-bold">{category.name}</h1>
      <BannerSlot banners={banners.top} placement="top" />
      {articles.length > 0 ? (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, index) => <ArticleCard key={article.id} article={article} priority={index === 0} />)}
        </div>
      ) : <p className="mt-6 text-muted-foreground">Ainda não há reportagens publicadas nesta editoria.</p>}
      <BannerSlot banners={banners.bottom} placement="bottom" />
    </main>
  );
}

function CategoryNotFound() {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Editoria não encontrada</h1><Link to="/" className="mt-6 inline-flex text-primary underline">Voltar para a página inicial</Link></main>;
}

function CategoryError() {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar a editoria</h1><p className="mt-3 text-muted-foreground">Tente novamente mais tarde.</p><Link to="/" className="mt-6 inline-flex text-primary underline">Voltar para a página inicial</Link></main>;
}