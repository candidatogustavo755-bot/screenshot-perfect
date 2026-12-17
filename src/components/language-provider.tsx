import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Language = "pt-BR" | "es-ES" | "fr-FR" | "en-US";

const dictionaries: Record<Language, Record<string, string>> = {
  "pt-BR": {},
  "es-ES": {
    search: "Buscar", searchPlaceholder: "Buscar noticias...", live: "EN VIVO", latest: "Últimas noticias", popular: "MÁS POPULARES",
    teams: "EQUIPOS", submit: "ENVÍE SU REPORTAJE", newsletter: "RECIBA NUESTROS INFORMATIVOS", subscribe: "SUSCRÍBASE",
    name: "Nombre", email: "Correo electrónico", home: "Inicio", readMore: "Lea el reportaje", empty: "La redacción está preparando las primeras publicaciones.",
  },
  "fr-FR": {
    search: "Rechercher", searchPlaceholder: "Rechercher des actualités...", live: "EN DIRECT", latest: "Dernières actualités", popular: "LES PLUS LUES",
    teams: "ÉQUIPES", submit: "ENVOYEZ VOTRE ARTICLE", newsletter: "RECEVEZ NOS INFORMATIONS", subscribe: "INSCRIVEZ-VOUS",
    name: "Nom", email: "E-mail", home: "Accueil", readMore: "Lire l'article", empty: "La rédaction prépare les premières publications.",
  },
  "en-US": {
    search: "Search", searchPlaceholder: "Search news...", live: "LIVE", latest: "Latest news", popular: "MOST POPULAR",
    teams: "TEAM", submit: "SEND YOUR STORY", newsletter: "GET OUR NEWSLETTER", subscribe: "SUBSCRIBE",
    name: "Name", email: "Email", home: "Home", readMore: "Read the story", empty: "Our newsroom is preparing its first publications.",
  },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, fallback: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("pt-BR");
  useEffect(() => {
    const saved = window.localStorage.getItem("jp-language");
    if (saved && ["pt-BR", "es-ES", "fr-FR", "en-US"].includes(saved)) setLanguageState(saved as Language);
  }, []);
  const setLanguage = (next: Language) => {
    setLanguageState(next);
    window.localStorage.setItem("jp-language", next);
    document.documentElement.lang = next;
  };
  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key, fallback) => dictionaries[language][key] ?? fallback,
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

export const languages: { code: Language; flag: string; label: string }[] = [
  { code: "pt-BR", flag: "🇧🇷", label: "Português (Brasil)" },
  { code: "es-ES", flag: "🇪🇸", label: "Español (España)" },
  { code: "fr-FR", flag: "🇫🇷", label: "Français (France)" },
  { code: "en-US", flag: "🇺🇸", label: "English (United States)" },
];
