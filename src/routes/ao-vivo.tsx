import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { getLivePage } from "@/lib/portal.functions";

export const Route = createFileRoute("/ao-vivo")({
  loader: () => getLivePage(),
  head: () => ({
    meta: [
      { title: "Ao Vivo | Jornal Popular" },
      { name: "description", content: "Transmissões públicas selecionadas pela redação do Jornal Popular." },
      { property: "og:title", content: "Ao Vivo | Jornal Popular" },
      { property: "og:description", content: "Acompanhe a transmissão ativa do Jornal Popular." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LivePage,
  errorComponent: LiveError,
  notFoundComponent: LiveUnavailable,
});

function LivePage() {
  const live = Route.useLoaderData();
  if (!live) return <LiveUnavailable />;
  const originalUrl = live.redirect_url || live.video_url || live.channel_url;
  return (
    <main className="container-editorial py-10">
      <p className="text-sm font-bold tracking-widest text-primary">● AO VIVO</p>
      <h1 className="mt-2 font-display text-4xl font-bold">{live.title || "Transmissão ao vivo"}</h1>
      {live.video_id ? (
        <div className="mt-6 aspect-video bg-ink">
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${live.video_id}`} title={live.title || "Transmissão ao vivo"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      ) : <p className="mt-6">A transmissão selecionada não permite incorporação. Use o endereço original para assistir.</p>}
      {originalUrl && <a href={originalUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex bg-primary px-5 py-3 font-semibold text-primary-foreground">Assistir no YouTube</a>}
    </main>
  );
}

function LiveUnavailable() {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Nenhuma transmissão ativa</h1><p className="mt-3 text-muted-foreground">A redação ainda não ativou uma transmissão ao vivo.</p><Link to="/" className="mt-6 inline-flex text-primary underline">Voltar para a página inicial</Link></main>;
}

function LiveError({ error }: ErrorComponentProps) {
  return <main className="container-editorial py-16"><h1 className="font-display text-4xl font-bold">Não foi possível carregar o Ao Vivo</h1><p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : "Tente novamente mais tarde."}</p></main>;
}
