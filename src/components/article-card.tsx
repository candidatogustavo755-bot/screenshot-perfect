import { Link } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import type { Article } from "@/lib/editorial.types";

export function ArticleImage({ article, priority = false, className = "" }: { article: Article; priority?: boolean; className?: string }) {
  if (!article.cover_url) {
    return (
      <div className={`flex items-center justify-center bg-secondary text-muted-foreground ${className}`} aria-label="Imagem não cadastrada">
        <Newspaper className="h-10 w-10" strokeWidth={1.25} />
      </div>
    );
  }
  return (
    <img
      src={article.cover_url}
      alt={article.cover_alt || article.title}
      className={`object-cover ${className}`}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

export function ArticleCard({ article, horizontal = false, priority = false }: { article: Article; horizontal?: boolean; priority?: boolean }) {
  return (
    <article className={horizontal ? "grid grid-cols-[112px_minmax(0,1fr)] gap-4 sm:grid-cols-[180px_minmax(0,1fr)]" : "group"}>
      <Link to="/noticia/$slug" params={{ slug: article.slug }} className="block overflow-hidden bg-secondary">
        <ArticleImage article={article} priority={priority} className={horizontal ? "aspect-square w-full transition-transform duration-500 group-hover:scale-105 sm:aspect-[4/3]" : "aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-105"} />
      </Link>
      <div className="min-w-0">
        {article.category && <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{article.category.name}</p>}
        <h3 className={horizontal ? "font-display text-xl font-bold leading-[1.05] sm:text-2xl" : "mt-2 font-display text-2xl font-bold leading-[1.05]"}>
          <Link to="/noticia/$slug" params={{ slug: article.slug }} className="transition-colors hover:text-primary">{article.title}</Link>
        </h3>
        {!horizontal && article.subtitle && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{article.subtitle}</p>}
      </div>
    </article>
  );
}
