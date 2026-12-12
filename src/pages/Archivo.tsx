import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import NovedadesRecientes from "@/components/sections/NovedadesRecientes";
import { OptimizedImage } from "@/components/OptimizedImage";
import { getOptimizedImageProps } from "@/lib/optimized-images";
import { Archive, ArrowLeft, ArrowRight, BookOpen, Search, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

type ArchiveSection = {
  title: string;
  description: string;
  to: string;
  tag: string;
  group: "Memoria" | "Conocimiento" | "Comunidad" | "Visual";
  entries: string;
  Icon: typeof BookOpen;
};

const sectionGroupMeta: Array<{
  key: ArchiveSection["group"];
  title: string;
  description: string;
}> = [
  {
    key: "Conocimiento",
    title: "Conocimiento scout",
    description: "Conceptos, material formativo y archivo histórico del grupo.",
  },
];

const secciones: ArchiveSection[] = [
  {
    title: "Scoutpedia",
    description:
      "Definiciones, términos, contenidos enciclopédicos y archivo histórico de Am Lagerfeuer del Grupo Scout.",
    to: "/archivo/scoutpedia",
    tag: "Historia y metodo",
    group: "Conocimiento",
    entries: "20+ entradas",
    Icon: BookOpen,
  },
];

const actividadReciente = [
  "Actualización de material histórico en Scoutpedia",
  "Archivo de ediciones de Am Lagerfeuer incorporado",
];

const FILTERS: Array<{ key: "all" | ArchiveSection["group"]; label: string }> = [
  { key: "all", label: "Explorar todo" },
  { key: "Conocimiento", label: "Conocimiento" },
];

const Archivo = () => {
  const communityImages = getOptimizedImageProps("community");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | ArchiveSection["group"]>("all");
  const [activeSectionTo, setActiveSectionTo] = useState<string>(secciones[0]!.to);

  const seccionesFiltradas = useMemo(() => {
    const term = query.trim().toLowerCase();
    return secciones.filter((section) => {
      if (activeFilter !== "all" && section.group !== activeFilter) return false;
      if (!term) return true;
      const text = (section.title + " " + section.description + " " + section.tag).toLowerCase();
      return text.includes(term);
    });
  }, [activeFilter, query]);

  useEffect(() => {
    if (seccionesFiltradas.length === 0) return;
    const activeVisible = seccionesFiltradas.some((section) => section.to === activeSectionTo);
    if (!activeVisible) setActiveSectionTo(seccionesFiltradas[0]!.to);
  }, [activeSectionTo, seccionesFiltradas]);

  const activeSection =
    seccionesFiltradas.find((section) => section.to === activeSectionTo) ??
    seccionesFiltradas[0] ??
    secciones[0];

  if (!activeSection) return null;

  const activeGroupMeta =
    sectionGroupMeta.find((group) => group.key === activeSection.group) ?? sectionGroupMeta[0];
  const activeIndex = Math.max(
    0,
    seccionesFiltradas.findIndex((section) => section.to === activeSection.to),
  );

  const goPrev = () => {
    if (seccionesFiltradas.length < 2) return;
    const prev = (activeIndex - 1 + seccionesFiltradas.length) % seccionesFiltradas.length;
    setActiveSectionTo(seccionesFiltradas[prev]!.to);
  };

  const goNext = () => {
    if (seccionesFiltradas.length < 2) return;
    const next = (activeIndex + 1) % seccionesFiltradas.length;
    setActiveSectionTo(seccionesFiltradas[next]!.to);
  };

  return (
    <main className="ng-public-community ng-archive-page">
      <section className="ng-archive-cover" aria-labelledby="archive-title">
        <div className="ng-archive-cover-copy">
          <p className="ng-kicker"><Archive aria-hidden="true" /> Archivo del Grupo</p>
          <p className="ng-archive-edition">MEMORIA · CONOCIMIENTO · COMUNIDAD</p>
          <h1 id="archive-title">Memoria viva del <em>Grupo Séptimo</em></h1>
          <p className="ng-archive-intro">Un archivo activo, navegable y en crecimiento: historia, documentos, términos scout y registros históricos del grupo.</p>
          <div className="ng-archive-shelf">
            <BookOpen aria-hidden="true" />
            <span>Scoutpedia</span>
            <strong>20+ entradas</strong>
          </div>
        </div>
        <figure className="ng-archive-photo">
          <OptimizedImage
            src={communityImages.src}
            webpSrc={communityImages.webpSrc}
            alt="Archivo histórico del Grupo Scout Séptimo"
            className="h-full w-full"
            objectFit="cover"
            priority
            width={1280}
            height={720}
          />
          <figcaption>Archivo del Grupo Scout Séptimo</figcaption>
        </figure>
      </section>

      <section id="secciones" className="ng-archive-explorer" aria-labelledby="archive-explorer-title">
        <header className="ng-archive-explorer-heading">
          <div>
            <p className="ng-kicker">Índice del archivo</p>
            <h2 id="archive-explorer-title">Explorar secciones</h2>
            <p>Buscá por tema para encontrar contenido más rápido.</p>
          </div>
          <label className="ng-archive-search">
            <span>Buscar en el archivo</span>
            <Search aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en archivo..."
              aria-label="Buscar en archivo"
            />
          </label>
        </header>

        <div className="ng-archive-filters" aria-label="Filtrar secciones">
          {FILTERS.map((filter) => (
            <button
              type="button"
              key={filter.key}
              onClick={() => setActiveFilter(filter.key)}
              aria-pressed={activeFilter === filter.key}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {seccionesFiltradas.length === 0 ? (
          <div className="ng-archive-empty" role="status">
            <Search aria-hidden="true" />
            <p>No encontramos resultados para <strong>{query}</strong>. Probá con otro término.</p>
          </div>
        ) : (
          <div className="ng-archive-layout">
            <nav className="ng-archive-index" aria-label="Secciones del archivo">
              <div className="ng-archive-index-label">
                <span>Sección activa</span>
                <strong>{activeIndex + 1}/{seccionesFiltradas.length}</strong>
              </div>
              {seccionesFiltradas.map((section, index) => {
                const Icon = section.Icon;
                const isActive = section.to === activeSection.to;
                return (
                  <button
                    type="button"
                    key={section.to}
                    onClick={() => setActiveSectionTo(section.to)}
                    aria-current={isActive ? "page" : undefined}
                    className={isActive ? "is-active" : undefined}
                  >
                    <span className="ng-archive-index-number">{String(index + 1).padStart(2, "0")}</span>
                    <Icon aria-hidden="true" />
                    <span className="ng-archive-index-copy"><small>{section.tag}</small><strong>{section.title}</strong><span>{section.description}</span></span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                );
              })}
              {seccionesFiltradas.length > 1 && (
                <div className="ng-archive-index-controls">
                  <Button variant="outline" onClick={goPrev}><ArrowLeft aria-hidden="true" />Anterior</Button>
                  <Button variant="outline" onClick={goNext}>Siguiente<ArrowRight aria-hidden="true" /></Button>
                </div>
              )}
            </nav>

            <article className="ng-archive-record">
              <header>
                <span className="ng-archive-record-icon"><activeSection.Icon aria-hidden="true" /></span>
                <div>
                  <p>{activeGroupMeta?.title}</p>
                  <h3>{activeSection.title}</h3>
                </div>
              </header>
              <p className="ng-archive-record-description">{activeSection.description}</p>
              <div className="ng-archive-record-meta"><span>{activeSection.tag}</span><span>{activeSection.entries}</span></div>
              <Link to={activeSection.to} className="ng-archive-open-link">
                Abrir sección <ArrowRight aria-hidden="true" />
              </Link>
              <section className="ng-archive-recent" aria-labelledby="archive-recent-title">
                <h4 id="archive-recent-title"><Sparkles aria-hidden="true" />Actividad reciente</h4>
                <ul>{actividadReciente.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            </article>
          </div>
        )}
      </section>

      <NovedadesRecientes />
    </main>
  );
};
export default Archivo;
