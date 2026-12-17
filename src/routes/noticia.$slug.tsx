import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { ArticleCard } from "@/components/article-card";
import { formatArticleDate } from "@/lib/editorial.types";
import { getArticleData } from "@/lib/portal.functions";

export const Route = createFileRoute("/noticia/$slug")({
  loader: async ({ params }) => {
    const result = await getArticleData({ data: { slug: params.slug } });
    if (!result) throw notFound();
    return result;
  },
  head: ({ loaderData }) => {
    const article = loaderData?.article;
    return {
      meta: [
        { title: article ? `${article.seo_title || article.title} | Jornal Popular` : "Reportagem | Jornal Popular" },
        { name: "description", content: article?.seo_description || article?.subtitle || "Reportagem do Jornal Popular." },
        { property: "og:title", content: article?.title || "Reportagem | Jornal Popular" },
        { property: "og:description", content: article?.subtitle || "Reportagem do Jornal Popular." },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(article ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: ArticlePage,
  errorComponent: ArticleError,
  notFoundComponent: ArticleNotFound,
});

function ArticlePage() {
  const { article, images, related } = Route.useLoaderData();
  return (
    <main>
      <article className="container-editorial max-w-4xl py-10">
        <nav className="text-sm text-muted-foreground" aria-label="Navegação estrutural"><Link to="/" className="hover:text-primary">Início</Link>{article.category && <> / <Link to="/editoria/$slug" params={{ slug: article.category.slug }} className="hover:text-primary">{article.category.name}</Link></>}</nav>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight sm:text-5xl">{article.title}</h1>
        {article.subtitle && <p className="mt-4 font-serif text-xl text-muted-foreground">{article.subtitle}</p>}
        <div className="mt-5 border-y py-3 text-sm text-muted-foreground">Por {article.author_name} · {formatArticleDate(article.published_at)}</div>
        {article.cover_url && <figure className="mt-7"><img src={article.cover_url} alt={article.cover_alt || article.title} fetchPriority="high" className="w-full object-cover" /></figure>}
        {article.correction_note && <aside className="mt-6 border-l-4 border-primary bg-brand-soft p-4"><strong>Atualização ou correção:</strong> {article.correction_note}</aside>}
        <div className="article-body mt-8">{article.content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        {images.map((image) => <img key={image.id} src={image.url} alt={image.alt} loading="lazy" className="mt-7 w-full object-cover" />)}
        {article.video_url && <p className="mt-7"><a href={article.video_url} target="_blank" rel="noreferrer" className="text-primary underline">Assistir ao vídeo relacionado</a></p>}
      </article>
      {related.length > 0 && <section className="container-editorial border-t py-10"><h2 className="headline-underline mb-7 font-display text-3xl font-bold">Notícias relacionadas</h2><div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">{related.map((item) => <ArticleCard key={item.id} article={item} />)}</div></section>}
    </main>
  );
}

function ArticleNotFound() {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Reportagem não encontrada</h1><p className="mt-3 text-muted-foreground">Este conteúdo não está publicado ou o endereço foi alterado.</p><Link to="/" className="mt-6 inline-flex text-primary underline">Voltar para a página inicial</Link></main>;
}

function ArticleError({ error }: ErrorComponentProps) {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar a reportagem</h1><p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : "Tente novamente mais tarde."}</p></main>;
}
