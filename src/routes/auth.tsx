import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthView = "sign-in" | "sign-up" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ mode: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Acesso administrativo | Jornal Popular" },
    { name: "description", content: "Acesso protegido ao painel administrativo do Jornal Popular." },
    { property: "og:title", content: "Acesso administrativo | Jornal Popular" },
    { property: "og:description", content: "Área restrita do Jornal Popular." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [view, setView] = useState<AuthView>("sign-in");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const resetting = search.mode === "reset";

  function changeView(next: AuthView) {
    setView(next);
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setError("");
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    try {
      if (view === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=reset`,
        });
        if (authError) throw authError;
        setMessage("Se o e-mail estiver cadastrado, enviaremos as instruções para redefinir a senha.");
        return;
      }
      if (view === "sign-up") {
        const confirmation = String(fields.get("confirmation") ?? "");
        if (password !== confirmation) throw new Error("As senhas não coincidem.");
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (authError) throw authError;
        if (data.session) {
          await navigate({ to: "/admin" });
        } else {
          setMessage("Cadastro criado. Confirme seu e-mail antes de entrar. O acesso administrativo depende de autorização.");
        }
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw new Error("E-mail ou senha incorretos, ou e-mail ainda não confirmado.");
      await navigate({ to: "/admin" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível concluir o acesso. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    const confirmation = String(fields.get("confirmation") ?? "");
    try {
      if (password !== confirmation) throw new Error("As senhas não coincidem.");
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) throw authError;
      await navigate({ to: "/admin" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível redefinir a senha. Abra novamente o link recebido por e-mail.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="container-editorial py-12">
      <div className="mx-auto max-w-md border p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Área restrita</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{resetting ? "Redefinir senha" : "Acesso administrativo"}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Somente contas autorizadas podem gerenciar o conteúdo do Jornal Popular.</p>
        {resetting ? (
          <form className="mt-7 space-y-4" onSubmit={(event) => void handleReset(event)}>
            <div className="space-y-2"><Label htmlFor="reset-password">Nova senha</Label><Input id="reset-password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
            <div className="space-y-2"><Label htmlFor="reset-confirmation">Confirme a nova senha</Label><Input id="reset-confirmation" name="confirmation" type="password" required minLength={8} autoComplete="new-password" /></div>
            <AuthMessages message={message} error={error} />
            <Button type="submit" className="w-full" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}Salvar nova senha</Button>
          </form>
        ) : (
          <>
            <div className="mt-6 flex border-b text-sm font-semibold">
              <button type="button" className={`flex-1 border-b-2 px-2 py-3 ${view === "sign-in" ? "border-primary text-primary" : "border-transparent"}`} onClick={() => changeView("sign-in")}>Entrar</button>
              <button type="button" className={`flex-1 border-b-2 px-2 py-3 ${view === "sign-up" ? "border-primary text-primary" : "border-transparent"}`} onClick={() => changeView("sign-up")}>Criar acesso</button>
            </div>
            <form key={view} className="mt-6 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
              <div className="space-y-2"><Label htmlFor="auth-email">E-mail</Label><Input id="auth-email" name="email" type="email" required autoComplete="email" /></div>
              {view !== "forgot" && <div className="space-y-2"><Label htmlFor="auth-password">Senha</Label><Input id="auth-password" name="password" type="password" required minLength={8} autoComplete={view === "sign-up" ? "new-password" : "current-password"} /></div>}
              {view === "sign-up" && <div className="space-y-2"><Label htmlFor="auth-confirmation">Confirme a senha</Label><Input id="auth-confirmation" name="confirmation" type="password" required minLength={8} autoComplete="new-password" /></div>}
              <AuthMessages message={message} error={error} />
              <Button type="submit" className="w-full" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}{view === "sign-in" ? "Entrar" : view === "sign-up" ? "Criar acesso" : "Enviar instruções"}</Button>
            </form>
            <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs">
              {view !== "forgot" ? <button type="button" className="text-primary underline" onClick={() => changeView("forgot")}>Esqueci minha senha</button> : <button type="button" className="text-primary underline" onClick={() => changeView("sign-in")}>Voltar para entrar</button>}
              <Link to="/" className="text-muted-foreground underline">Voltar ao site</Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function AuthMessages({ message, error }: { message: string; error: string }) {
  return <>{message && <p role="status" className="text-sm leading-relaxed text-success">{message}</p>}{error && <p role="alert" className="text-sm leading-relaxed text-destructive">{error}</p>}</>;
}
