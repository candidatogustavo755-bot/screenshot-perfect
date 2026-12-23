import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { Menu, Search, X, ChevronDown, ArrowUpRight, Radio } from "lucide-react";
import { FaInstagram, FaFacebookF, FaYoutube, FaTiktok, FaWhatsapp } from "react-icons/fa6";
import type { ReactNode } from "react";
import type { SocialLinks } from "@/lib/editorial.types";
import { layoutQueryOptions } from "@/lib/portal.queries";
import logo from "@/assets/logo-jornal-popular.png.asset.json";
import { PortalLink } from "./portal-link";
import { LiveMiniPlayer } from "./live-mini-player";
import { NewsletterForm } from "./newsletter-form";

function SocialIcons({ social }: { social: SocialLinks }) {
  const items = [{ key: "instagram", label: "Instagram", Icon: FaInstagram }, { key: "facebook", label: "Facebook", Icon: FaFacebookF }, { key: "youtube", label: "YouTube", Icon: FaYoutube }, { key: "tiktok", label: "TikTok", Icon: FaTiktok }, { key: "whatsapp", label: "WhatsApp", Icon: FaWhatsapp }] as const;
  return <div className="flex items-center gap-5">{items.map(({ key, label, Icon }) => social[key] && /^https:\/\//.test(social[key] || "") ? <a key={key} href={social[key]} target="_blank" rel="noreferrer" aria-label={label} className="transition-opacity hover:opacity-60"><Icon className="size-5" /></a> : null)}</div>;
}

export function PortalShell({ children }: { children: ReactNode }) {
  const { data: layout } = useSuspenseQuery(layoutQueryOptions());
  const [open, setOpen] = useState(false);
  const [citiesOpen, setCitiesOpen] = useState(false);
  const main = layout.navigation.filter((item) => item.menu === "main");
  const cities = layout.navigation.filter((item) => item.menu === "cities");
  const side = [...main, ...cities.filter((city) => !main.some((item) => item.destination === city.destination))];
  return <>
    <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-background focus:p-4">Ir para o conteúdo</a>
    <header className="border-b border-primary/20 bg-background">
      <div className="container-editorial flex min-h-9 items-center justify-between border-b text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        <span>Informação com responsabilidade</span><span className="hidden sm:block">Jornalismo independente</span>
      </div>
      <div className="container-editorial grid h-28 grid-cols-[1fr_auto_1fr] items-center sm:h-36">
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild><button type="button" aria-label="Abrir menu" className="flex w-fit items-center gap-2 py-3 text-xs font-bold"><Menu className="size-6" /><span className="hidden sm:inline">MENU</span></button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-md" />
            <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(390px,90vw)] flex-col border-r bg-background/90 p-7 shadow-2xl backdrop-blur-xl">
              <Dialog.Title className="sr-only">Menu do Jornal Popular</Dialog.Title><Dialog.Description className="sr-only">Editorias, cidades e informações do portal.</Dialog.Description>
              <Dialog.Close className="absolute right-4 top-4 p-2" aria-label="Fechar menu"><X className="size-5" /></Dialog.Close>
              <img src={logo.url} alt="Jornal Popular" width={1920} height={645} className="mb-6 mt-5 w-64 object-contain" />
              <SocialIcons social={layout.social} />
              <nav aria-label="Menu lateral" className="mt-6 overflow-y-auto border-t pt-3">
                {side.map((item) => <PortalLink key={item.id} destination={item.destination} onClick={() => setOpen(false)} className="block border-b py-3 font-serif text-xl hover:text-primary">{item.label}</PortalLink>)}
                <PortalLink destination="/envie-sua-materia" onClick={() => setOpen(false)} className="block border-b py-3 font-serif text-xl hover:text-primary">Envie sua Matéria</PortalLink>
                <PortalLink destination="/equipes" onClick={() => setOpen(false)} className="block border-b py-3 font-serif text-xl hover:text-primary">Equipes</PortalLink>
                <Link to="/admin" onClick={() => setOpen(false)} className="block py-3 font-serif text-xl hover:text-primary">Admin</Link>
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link to="/" aria-label="Jornal Popular — página inicial"><img src={logo.url} alt="Jornal Popular" width={1920} height={645} fetchPriority="high" className="w-44 object-contain sm:w-64" /></Link>
        <Link to="/busca" className="ml-auto flex items-center gap-2 py-3 text-xs font-bold" aria-label="Buscar notícias"><span className="hidden sm:inline">BUSCAR</span><Search className="size-5" /></Link>
      </div>
      <nav aria-label="Menu principal" className="bg-primary text-primary-foreground">
        <div className="container-editorial flex min-h-12 items-center justify-between gap-5 overflow-x-auto text-xs font-bold">
          {main.map((item) => item.label === "CIDADES" ? <Popover.Root key={item.id} open={citiesOpen} onOpenChange={setCitiesOpen}>
            <Popover.Trigger className="flex shrink-0 items-center gap-1 py-4">CIDADES<ChevronDown className="size-3" /></Popover.Trigger>
            <Popover.Portal><Popover.Content align="start" sideOffset={0} className="z-30 w-60 border bg-background p-0 text-foreground shadow-lg">
              <Link to="/editoria/$slug" params={{ slug: "cidades" }} onClick={() => setCitiesOpen(false)} className="block border-b px-5 py-3 font-serif hover:text-primary">Todas as cidades</Link>
              {cities.map((city) => <PortalLink key={city.id} destination={city.destination} onClick={() => setCitiesOpen(false)} className="block border-b px-5 py-3 font-serif hover:text-primary">{city.label}</PortalLink>)}
            </Popover.Content></Popover.Portal>
          </Popover.Root> : <PortalLink key={item.id} destination={item.destination} className="flex shrink-0 items-center gap-1.5 py-4 hover:opacity-75">{item.label === "AO VIVO" && <Radio className="size-3.5" />}{item.label}</PortalLink>)}
        </div>
      </nav>
    </header>
    <div id="conteudo">{children}</div>
    <footer className="mt-12 bg-ink text-ink-foreground">
      <div className="container-editorial grid gap-12 py-12 lg:grid-cols-[1fr_1.3fr]">
        <div><img src={logo.url} alt="Jornal Popular" width={1920} height={645} loading="lazy" className="mb-5 w-56 object-contain" /><p className="mb-6 max-w-sm text-sm leading-relaxed text-ink-foreground/65">Jornalismo independente. Um olhar atento para as cidades, o Brasil e os assuntos que fazem parte da sua vida.</p><SocialIcons social={layout.social} /></div>
        <div><h2 className="mb-5 flex items-center gap-2 font-display text-2xl font-bold">RECEBA NOSSOS INFORMATIVOS <ArrowUpRight className="size-5 text-primary" /></h2><NewsletterForm dark /></div>
      </div>
      <div className="container-editorial flex flex-wrap gap-x-6 gap-y-3 border-t border-ink-foreground/15 py-6 text-xs text-ink-foreground/65">
        {[["termos-de-uso","Termos de Uso"],["politica-de-privacidade","Política de Privacidade"],["contato","Contato"],["publicidade","Publicidade"]].map(([slug,label]) => slug && <Link key={slug} to="/institucional/$slug" params={{ slug }} className="hover:text-ink-foreground">{label}</Link>)}
        <Link to="/equipes" className="hover:text-ink-foreground">Equipes</Link><Link to="/admin" className="hover:text-ink-foreground">Admin</Link><span className="sm:ml-auto">© JORNAL POPULAR. Todos os direitos reservados.</span>
      </div>
    </footer>
    <LiveMiniPlayer live={layout.live} />
  </>;
}
