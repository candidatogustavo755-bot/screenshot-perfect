import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Newspaper, MapPin } from "lucide-react";
import { ArticleCard, ArticleImage } from "@/components/article-card";
import { TeamSection } from "@/components/team-section";
import { homeQueryOptions } from "@/lib/portal.queries";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQueryOptions()),
  head: () => ({ meta: [
    { title: "Jornal Popular | Informação com responsabilidade" },
    { name: "description", content: "Acompanhe as notícias das cidades, política, esportes, entretenimento e Brasil no Jornal Popular." },
    { property: "og:title", content: "Jornal Popular | Informação com responsabilidade" },
    { property: "og:description", content: "Jornalismo independente: cidades, política, esportes, entretenimento e Brasil." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HomePage,
  errorComponent: () => <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar as notícias</h1><p className="mt-4">Tente novamente mais tarde.</p></main>,
  notFoundComponent: () => <main className="container-editorial py-16">Página não encontrada.</main>,
});

function HomePage() {
  const { data } = useSuspenseQuery(homeQueryOptions());
  const headline = data.articles.find((article) => article.headline) ?? data.articles[0];
  const secondary = data.articles.filter((article) => article.id !== headline?.id).slice(0, 4);
  const cities = data.categories.filter((category) => category.kind === "city");
  return <main>
    <div className="container-editorial">
      <div className="flex items-center justify-between gap-4 border-b py-4 text-[10px] font-bold uppercase tracking-[0.16em]"><span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-primary" />JORNAL POPULAR</span><Link to="/equipes" className="text-muted-foreground hover:text-primary">Conheça nossa equipe <ArrowUpRight className="ml-1 inline size-3" /></Link></div>
      <section className="grid gap-8 py-9 lg:grid-cols-[minmax(0,2.1fr)_minmax(250px,1fr)]" aria-label="Destaques">
        <div>
          {headline ? <article><Link to="/noticia/$slug" params={{ slug: headline.slug }}><ArticleImage article={headline} priority className="aspect-[16/9] w-full" /><p className="mt-5 text-xs font-bold uppercase tracking-widest text-primary">{headline.category?.name}</p><h1 className="mt-2 font-display text-5xl font-bold leading-none sm:text-6xl">{headline.title}</h1></Link><p className="mt-4 text-muted-foreground">{headline.subtitle}</p></article> : <div className="relative flex min-h-[350px] flex-col justify-between border-b-4 border-primary bg-secondary p-7 sm:min-h-[420px] sm:p-10">
            <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">A informação começa aqui</span><Newspaper strokeWidth={1} className="size-7 text-primary" /></div>
            <div className="mt-12"><h1 className="max-w-xl font-display text-5xl font-bold leading-[0.95] sm:text-7xl">Um olhar próximo.<br /><span className="text-primary">Uma voz independente.</span></h1><p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">O JORNAL POPULAR acompanha o que importa para você. As primeiras reportagens aparecerão aqui assim que forem publicadas pela redação.</p></div>
            <Link to="/editoria/$slug" params={{ slug: "noticias" }} className="mt-8 flex w-fit items-center gap-3 text-xs font-bold uppercase tracking-wider">Explore nossas editorias <ArrowRight className="size-4 text-primary" /></Link>
          </div>}
          {secondary.length > 0 && <div className="mt-7 grid gap-6 sm:grid-cols-2">{secondary.map((article) => <ArticleCard key={article.id} article={article} />)}</div>}
        </div>
        <aside className="border-t pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <h2 className="headline-underline font-display text-3xl font-bold">Últimas notícias</h2>
          {data.articles.length ? <div className="divide-y">{data.articles.slice(0,5).map((article) => <article key={article.id} className="py-5"><p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-primary">{article.category?.name}</p><Link to="/noticia/$slug" params={{ slug: article.slug }} className="font-display text-2xl font-bold leading-tight hover:text-primary">{article.title}</Link></article>)}</div> : <div className="border-b py-6"><p className="font-serif text-xl">O próximo capítulo está por vir.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Ainda não há notícias publicadas. Nosso compromisso é com informação real e verificada.</p></div>}
          <div className="mt-8"><p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest"><MapPin className="size-4 text-primary" />Perto de você</p><div className="flex flex-wrap gap-2">{cities.map((city) => <Link key={city.id} to="/cidade/$slug" params={{ slug: city.slug }} className="border px-3 py-2 text-xs hover:border-primary hover:text-primary">{city.name}</Link>)}</div></div>
          <div className="mt-8 border-t pt-6"><h2 className="font-display text-2xl font-bold">Mais populares</h2>{data.popular.length ? data.popular.map((article, index) => <Link key={article.id} to="/noticia/$slug" params={{ slug: article.slug }} className="mt-4 flex gap-3 font-display text-lg font-bold"><span className="text-3xl text-primary">{String(index+1).padStart(2,"0")}</span>{article.title}</Link>) : <p className="mt-3 text-xs leading-relaxed text-muted-foreground">As reportagens mais lidas serão exibidas quando houver registros de audiência.</p>}</div>
        </aside>
      </section>
      <section className="border-t py-8"><div className="mb-6 flex items-center justify-between"><h2 className="headline-underline font-display text-3xl font-bold">Nossas editorias</h2><span className="text-[10px] uppercase tracking-widest text-muted-foreground">Diferentes assuntos. O mesmo compromisso.</span></div><div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">{data.categories.filter((category) => category.kind === "editorial").slice(0,8).map((category) => <Link key={category.id} to="/editoria/$slug" params={{ slug: category.slug }} className="flex items-center justify-between border-b py-4 font-display text-xl font-bold hover:text-primary">{category.name}<ArrowUpRight className="size-4 text-primary" /></Link>)}</div></section>
      {data.categories.filter((category) => data.articles.some((article) => article.category_id === category.id)).map((category) => <section key={category.id} className="border-t py-8"><h2 className="headline-underline mb-6 font-display text-3xl font-bold">{category.name}</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.articles.filter((article) => article.category_id === category.id).slice(0,3).map((article) => <ArticleCard key={article.id} article={article} />)}</div></section>)}
    </div>
    <TeamSection members={data.teams} />
    <section className="container-editorial flex flex-wrap items-center justify-between gap-6 py-9"><div><p className="text-xs font-bold uppercase tracking-wider text-primary">Sua comunidade também tem voz</p><h2 className="mt-2 font-display text-3xl font-bold">Tem uma história para compartilhar?</h2></div><Link to="/envie-sua-materia" className="flex items-center gap-4 bg-ink px-6 py-4 text-xs font-bold text-ink-foreground">ENVIE SUA MATÉRIA <ArrowRight className="size-4" /></Link></section>
  </main>;
}
