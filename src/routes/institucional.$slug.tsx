import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { getInstitutionalPage } from "@/lib/portal.functions";

export const Route = createFileRoute("/institucional/$slug")({
  loader: async ({ params }) => {
    const page = await getInstitutionalPage({ data: { slug: params.slug } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title || "Informações"} | Jornal Popular` },
      { name: "description", content: loaderData?.content.slice(0, 155) || "Informações institucionais do Jornal Popular." },
      { property: "og:title", content: `${loaderData?.title || "Informações"} | Jornal Popular` },
      { property: "og:description", content: loaderData?.content.slice(0, 155) || "Informações institucionais do Jornal Popular." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
    ],
  }),
  component: InstitutionalPage,
  errorComponent: InstitutionalError,
  notFoundComponent: InstitutionalNotFound,
});

function InstitutionalPage() {
  const page = Route.useLoaderData();
  return <main className="container-editorial max-w-3xl py-12"><p className="text-sm text-muted-foreground"><Link to="/" className="hover:text-primary">Início</Link> / {page.title}</p><h1 className="mt-6 font-display text-5xl font-bold">{page.title}</h1><div className="article-body mt-8"><p>{page.content}</p></div></main>;
}

function InstitutionalNotFound() {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Página não encontrada</h1><Link to="/" className="mt-6 inline-flex text-primary underline">Voltar para a página inicial</Link></main>;
}

function InstitutionalError({ error }: ErrorComponentProps) {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar esta página</h1><p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : "Tente novamente mais tarde."}</p></main>;
}
