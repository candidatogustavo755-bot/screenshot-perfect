import type { TeamMember } from "@/lib/editorial.types";
import { useLanguage } from "./language-provider";

export function TeamSection({ members }: { members: TeamMember[] }) {
  const { t } = useLanguage();
  if (!members.length) return null;
  return (
    <section className="bg-primary py-12 text-primary-foreground" aria-labelledby="teams-heading">
      <div className="container-editorial">
        <div className="mb-8 flex items-center gap-5">
          <h2 id="teams-heading" className="shrink-0 font-display text-4xl font-bold tracking-tight">{t("teams", "EQUIPES")}</h2>
          <div className="h-px flex-1 bg-primary-foreground/45" />
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <article key={member.id} className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-5">
              {member.photo_url && <img src={member.photo_url} alt={`Fotografia de ${member.name}`} loading="lazy" className="h-20 w-20 rounded-full border border-primary-foreground/30 object-cover" />}
              <div className="min-w-0">
                <h3 className="font-display text-2xl font-bold">{member.name}</h3>
                {member.profile_url ? (
                  <a href={member.profile_url} target="_blank" rel="noreferrer" className="mt-1 block text-sm leading-relaxed underline decoration-primary-foreground/30 underline-offset-4 transition-colors hover:decoration-primary-foreground">{member.bio}</a>
                ) : <p className="mt-1 text-sm leading-relaxed">{member.bio}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
