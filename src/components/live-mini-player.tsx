import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ExternalLink, Maximize2, Minus, X } from "lucide-react";
import type { LiveStream } from "@/lib/editorial.types";

export function LiveMiniPlayer({ live }: { live: LiveStream | null }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [closed, setClosed] = useState(false);
  const [minimized, setMinimized] = useState(false);
  if (!live?.active || !live.video_id || closed || pathname === "/ao-vivo" || live.display_mode === "page") return null;
  const originalUrl = live.redirect_url || live.video_url || live.channel_url;
  return (
    <aside className="fixed bottom-4 right-4 z-30 w-[min(340px,calc(100vw-2rem))] border border-ink/20 bg-ink text-ink-foreground shadow-2xl" aria-label="Transmissão ao vivo compacta">
      <div className="flex min-h-10 items-center gap-2 px-3">
        <span className="h-2 w-2 rounded-full bg-primary" />
        <span className="text-xs font-bold tracking-wider">AO VIVO</span>
        <div className="ml-auto flex items-center">
          <button type="button" onClick={() => setMinimized(!minimized)} className="p-2" aria-label={minimized ? "Restaurar player" : "Minimizar player"}><Minus className="h-4 w-4" /></button>
          <button type="button" onClick={() => setClosed(true)} className="p-2" aria-label="Fechar player compacto"><X className="h-4 w-4" /></button>
        </div>
      </div>
      {!minimized && (
        <>
          <div className="aspect-video">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${live.video_id}`} title={live.title || "Transmissão ao vivo"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
          <div className="flex items-center gap-2 p-2">
            <Link to="/ao-vivo" className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold"><Maximize2 className="h-3.5 w-3.5" /> Ampliar</Link>
            {originalUrl && <a href={originalUrl} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-xs">YouTube <ExternalLink className="h-3.5 w-3.5" /></a>}
          </div>
        </>
      )}
    </aside>
  );
}
