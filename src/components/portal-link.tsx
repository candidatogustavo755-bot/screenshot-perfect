import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function PortalLink({ destination, children, className = "", onClick }: { destination: string; children: ReactNode; className?: string; onClick?: () => void }) {
  const category = /^\/editoria\/([a-z0-9-]+)$/.exec(destination);
  const city = /^\/cidade\/([a-z0-9-]+)$/.exec(destination);
  const page = /^\/institucional\/([a-z0-9-]+)$/.exec(destination);
  if (category?.[1]) return <Link to="/editoria/$slug" params={{ slug: category[1] }} className={className} onClick={onClick}>{children}</Link>;
  if (city?.[1]) return <Link to="/cidade/$slug" params={{ slug: city[1] }} className={className} onClick={onClick}>{children}</Link>;
  if (page?.[1]) return <Link to="/institucional/$slug" params={{ slug: page[1] }} className={className} onClick={onClick}>{children}</Link>;
  if (destination === "/ao-vivo") return <Link to="/ao-vivo" className={className} onClick={onClick}>{children}</Link>;
  if (destination === "/equipes") return <Link to="/equipes" className={className} onClick={onClick}>{children}</Link>;
  if (destination === "/envie-sua-materia") return <Link to="/envie-sua-materia" className={className} onClick={onClick}>{children}</Link>;
  if (/^https:\/\//.test(destination)) return <a href={destination} target="_blank" rel="noreferrer" className={className} onClick={onClick}>{children}</a>;
  return null;
}
