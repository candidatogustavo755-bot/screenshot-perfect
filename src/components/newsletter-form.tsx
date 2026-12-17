import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { subscribeNewsletter } from "@/lib/portal.functions";
import { useLanguage } from "./language-provider";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const { t } = useLanguage();
  const subscribe = useServerFn(subscribeNewsletter);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const mutation = useMutation({ mutationFn: subscribe });
  const succeeded = mutation.data?.ok;

  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      mutation.mutate({ data: { name, email, consent } });
    }}>
      {succeeded ? (
        <div className="flex items-center gap-3 border border-current/20 p-4 text-sm" role="status">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p>Inscrição confirmada. Obrigado por receber nossos informativos.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sr-only" htmlFor={dark ? "footer-name" : "newsletter-name"}>{t("name", "Nome")}</label>
            <input id={dark ? "footer-name" : "newsletter-name"} value={name} onChange={(event) => setName(event.target.value)} required minLength={2} placeholder={t("name", "Nome")} autoComplete="name" className={`min-w-0 border px-4 py-3 text-sm outline-hidden ${dark ? "border-sidebar-border bg-sidebar text-sidebar-foreground placeholder:text-sidebar-foreground/60" : "border-input bg-background text-foreground"}`} />
            <label className="sr-only" htmlFor={dark ? "footer-email" : "newsletter-email"}>{t("email", "E-mail")}</label>
            <input id={dark ? "footer-email" : "newsletter-email"} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder={t("email", "E-mail")} autoComplete="email" className={`min-w-0 border px-4 py-3 text-sm outline-hidden ${dark ? "border-sidebar-border bg-sidebar text-sidebar-foreground placeholder:text-sidebar-foreground/60" : "border-input bg-background text-foreground"}`} />
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed opacity-80">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required className="mt-0.5 accent-primary" />
            <span>Concordo em receber os informativos e li a <Link to="/institucional/$slug" params={{ slug: "politica-de-privacidade" }} className="underline underline-offset-2">Política de Privacidade</Link>.</span>
          </label>
          {mutation.data && !mutation.data.ok && <p className="text-sm text-warning" role="alert">{mutation.data.message}</p>}
          {mutation.isError && <p className="text-sm text-warning" role="alert">Não foi possível concluir a inscrição. Verifique os dados e tente novamente.</p>}
          <button type="submit" disabled={mutation.isPending || !consent} className="inline-flex min-h-11 items-center justify-center gap-2 bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
            {mutation.isPending && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {t("subscribe", "INSCREVA-SE")}
          </button>
        </>
      )}
    </form>
  );
}
