import { createFileRoute, Link } from "@tanstack/react-router";
import { TeamSection } from "@/components/team-section";
import { getTeamsData } from "@/lib/portal.functions";
export const Route = createFileRoute("/equipes")({
  loader: () => getTeamsData(),
  head: () => ({ meta: [{ title: "Equipes | Jornal Popular" },{ name: "description", content: "Conheça a equipe e o fundador do Jornal Popular." },{ property: "og:title", content: "Equipes | Jornal Popular" },{ property: "og:description", content: "As pessoas por trás do Jornal Popular." },{ property: "og:type", content: "website" },{ name: "twitter:card", content: "summary" }] }),
  component: () => { const teams = Route.useLoaderData(); return <main><div className="container-editorial py-10"><Link to="/" className="text-sm text-muted-foreground">Início /</Link><h1 className="mt-6 font-display text-5xl font-bold">Quem faz o Jornal Popular</h1><p className="mt-4 font-serif text-xl text-muted-foreground">Conheça as pessoas por trás do nosso jornal.</p></div>{teams.length ? <TeamSection members={teams} /> : <p className="container-editorial py-10">Nenhum perfil público cadastrado.</p>}</main>; },
  errorComponent: () => <main className="container-editorial py-16">Não foi possível carregar a equipe. Tente novamente mais tarde.</main>,
  notFoundComponent: () => <main className="container-editorial py-16">Equipe não encontrada.</main>,
});
