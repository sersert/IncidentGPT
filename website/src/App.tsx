import { useEffect, useRef, useState } from "react";
import { DocsSidebar } from "./components/DocsSidebar";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { MobileNavigation } from "./components/MobileNavigation";
import { TableOfContents } from "./components/TableOfContents";
import {
  buildRoute,
  getRouteByPath,
  parseRouteHash,
  routes,
  repo,
} from "./data/navigation";
import { readPreference, savePreference } from "./lib/preferences";
import { detectInitialLanguage, translations } from "./i18n";
import type { Language, ThemeMode } from "./i18n/types";
import { ArchitecturePage } from "./pages/ArchitecturePage";
import { ConfigurationPage } from "./pages/ConfigurationPage";
import { HomePage } from "./pages/HomePage";
import { GuidePage } from "./pages/GuidePage";
import { getGuide, referenceSections } from "./data/guides";
import { ArrowRight, ArrowUp, FileText } from "lucide-react";

function getThemeFromStorage(): ThemeMode {
  const stored = readPreference("incidentgpt-theme");
  return stored === "dark" || stored === "light" || stored === "system"
    ? stored
    : "system";
}

function resolveTheme(theme: ThemeMode): "dark" | "light" {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return theme;
}

export default function App() {
  const [{ language, path, section }, setRoute] = useState(() =>
    parseRouteHash(window.location.hash, detectInitialLanguage()),
  );
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    getThemeFromStorage(),
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const route = getRouteByPath(path);
  const t = translations[language];
  const guide = getGuide(language, route.id);
  const info =
    guide ??
    (route.id === "configuration" || route.id === "architecture"
      ? t.pages[route.id]
      : t.meta);
  const toc = guide?.sections ?? referenceSections(route.id, t);
  const isHome = route.id === "overview";
  const next = routes[routes.indexOf(route) + 1];

  useEffect(() => {
    function syncHash() {
      const parsed = parseRouteHash(window.location.hash, language);
      setRoute(parsed);
    }
    savePreference("incidentgpt-language", language);
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = isHome ? t.meta.title : `${info.title} · IncidentGPT`;
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (description) {
      description.content = info.description;
    }
  }, [language, info, isHome, t]);

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(theme);
    };
    apply();
    savePreference("incidentgpt-theme", theme);
    const query = window.matchMedia("(prefers-color-scheme: light)");
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [theme]);

  function setLanguage(next: Language) {
    window.location.hash = buildRoute(next, route.path, section);
  }

  function setTheme(next: ThemeMode) {
    setThemeState(next);
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = section && document.getElementById(section);
      if (target)
        target.scrollIntoView({ block: "start", behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [path, section, language]);

  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        {t.common.skip}
      </a>
      <Header
        t={t}
        language={language}
        theme={theme}
        activePage={route.id}
        onLanguageChange={setLanguage}
        onThemeChange={setTheme}
        onMenuOpen={() => setMenuOpen(true)}
        menuButtonRef={menuButtonRef}
        menuOpen={menuOpen}
      />
      <MobileNavigation
        open={menuOpen}
        triggerRef={menuButtonRef}
        t={t}
        language={language}
        theme={theme}
        activePage={route.id}
        onClose={() => setMenuOpen(false)}
        onLanguageChange={setLanguage}
        onThemeChange={setTheme}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className={isHome ? "home-main" : "docs-shell"}
      >
        {!isHome ? (
          <DocsSidebar t={t} language={language} activePage={route.id} />
        ) : null}
        <div className="content-column">
          {!isHome ? (
            <header className="page-header">
              <p className="breadcrumbs">
                <a href={buildRoute(language, "")}>
                  {t.common.breadcrumbsHome}
                </a>
                <span aria-hidden="true"> / </span>
                {t.navigation[route.id]}
              </p>
              <h1>{info.title}</h1>
              <p>{info.description}</p>
            </header>
          ) : null}
          {!isHome && (
            <details className="compact-contents" key={path}>
              <summary>{t.common.tableOfContents}</summary>
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={buildRoute(language, path, item.id)}
                  onClick={(event) =>
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open")
                  }
                >
                  {item.label}
                </a>
              ))}
            </details>
          )}
          {guide ? (
            <GuidePage guide={guide} language={language} t={t} />
          ) : route.id === "configuration" ? (
            <ConfigurationPage t={t} language={language} />
          ) : route.id === "architecture" ? (
            <ArchitecturePage t={t} />
          ) : (
            <HomePage t={t} language={language} />
          )}
          {!isHome && (
            <nav className="article-links" aria-label={t.common.navigation}>
              {guide && (
                <a
                  href={`${repo}/blob/main/website/docs/${language}/${path}.md`}
                >
                  <FileText size={16} />
                  {t.common.source}
                </a>
              )}
              {next && (
                <a href={buildRoute(language, next.path)}>
                  {t.common.next} · {t.navigation[next.id]}{" "}
                  <ArrowRight size={16} />
                </a>
              )}
            </nav>
          )}
        </div>
        {!isHome && toc.length ? (
          <TableOfContents
            items={toc}
            language={language}
            path={path}
            label={t.common.tableOfContents}
            active={section}
          />
        ) : null}
      </main>
      {!isHome && (
        <button
          type="button"
          className="back-to-top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            })
          }
        >
          <ArrowUp size={14} /> {t.common.top}
        </button>
      )}
      <Footer t={t} language={language} />
    </>
  );
}
