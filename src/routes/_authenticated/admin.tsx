import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { AdminBanners } from "@/components/admin-banners";
import { Button } from "@/components/ui/button";
import { adminBannersQueryOptions } from "@/lib/banners.queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminBannersQueryOptions()),
  head: () => ({ meta: [
    { title: "Anúncios em Banner | Painel Jornal Popular" },
    { name: "description", content: "Gerenciamento administrativo dos banners do Jornal Popular." },
    { property: "og:title", content: "Anúncios em Banner | Jornal Popular" },
    { property: "og:description", content: "Área administrativa do Jornal Popular." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: AdminPage,
  errorComponent: AdminError,
  notFoundComponent: () => <main className="container-editorial py-16">Página administrativa não encontrada.</main>,
});

function AdminPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="container-editorial py-10">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Painel administrativo</p>
          <h1 className="mt-2 font-display text-5xl font-bold">Anúncios em Banner</h1>
        </div>
        <Button type="button" variant="outline" onClick={() => void handleSignOut()} disabled={signingOut}>
          <LogOut className="size-4" />{signingOut ? "Saindo..." : "Sair"}
        </Button>
      </div>
      <AdminBanners />
    </main>
  );
}

function AdminError() {
  return (
    <main className="container-editorial py-16">
      <h1 className="font-display text-4xl font-bold">Acesso ao painel indisponível</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">Entre com uma conta autorizada como administrador. Se o problema continuar, tente entrar novamente.</p>
      <div className="mt-6 flex gap-4">
        <Link to="/auth" className="bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Ir para o acesso</Link>
        <Link to="/" className="border px-5 py-3 text-sm font-bold">Voltar ao site</Link>
      </div>
    </main>
  );
}
