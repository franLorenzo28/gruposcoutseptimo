import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";
import NovedadesRecientes from "@/components/sections/NovedadesRecientes";
import {
  BookOpen,
  FileText,
  Flame,
  Library,
  Sparkles,
  Trophy,
  Flag,
  User,
  Users,
  Plus,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { PageGridBackground } from "@/components/PageGridBackground";
import { useUser } from "@/hooks/useUser";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "grupo_scout_scoutpedia";
const MODE = (import.meta.env.VITE_BACKEND || "supabase").toLowerCase();

type TopicCategory =
  | "referentes"
  | "metodo"
  | "obras"
  | "biblioteca"
  | "mistica";

type Topic = {
  id: string;
  title: string;
  category: TopicCategory;
  icon: string;
  eyebrow: string;
  summary: string;
  paragraphs: string[];
  bullets?: string[];
  note?: string;
  featured?: boolean;
};

const iconMap: Record<string, React.ElementType> = {
  User,
  Trophy,
  Sparkles,
  Users,
  Flag,
  BookOpen,
  Library,
  FileText,
  Flame,
};

const defaultTopics: Topic[] = [
  {
    id: "baden-powell",
    title: "Sir Baden-Powell of Gilwell",
    category: "referentes",
    icon: "User",
    eyebrow: "Fundador",
    summary: "1857-1941. Impulsor del Movimiento Scout y su marco educativo.",
    featured: true,
    paragraphs: [
      "Vivio servicio militar activo en India y Africa antes de la Guerra de los Boers en Sur Africa.",
      "Por su trabajo en la organizacion de los movimientos Boy Scouts y Girl Scouts recibio el titulo de Sir en 1929.",
      "Entre sus publicaciones destacan Escultismo para Muchachos (1908), Rovering to Success (1922) y Scouting and Youth Movements (1929).",
      "A partir de la observacion del juego identifica la pertenencia a pequenos grupos y la vida comunitaria como dinamismos centrales para educar.",
    ],
  },
  {
    id: "roland-philipps",
    title: "Roland Erasmus Philipps",
    category: "referentes",
    icon: "Trophy",
    eyebrow: "Colaborador clave",
    summary: "1890-1916. Referente temprano del Sistema de Patrullas.",
    paragraphs: [
      "Fue politico, militar y escritor britanico. Colaboro con Baden-Powell en los primeros anos del Movimiento Scout.",
      "Se desempeno como Comisionado Scout entre 1912 y 1914.",
      "Escribio El Sistema de Patrullas, obra complementaria a Escultismo para Muchachos.",
    ],
  },
  {
    id: "kipling",
    title: "Rudyard Kipling",
    category: "referentes",
    icon: "Sparkles",
    eyebrow: "Inspiracion literaria",
    summary: "Autor de El Libro de la Selva, base simbolica de la mistica de manada.",
    paragraphs: [
      "Nacio en Bombay en 1865 y fallecio en Londres en 1936.",
      "Trabajo como periodista en India y luego escribio obras para ninos y adultos.",
      "Recibio el Premio Nobel de Literatura en 1907.",
      "Sus textos aportaron relatos y simbolos adoptados pedagogicamente por el escultismo.",
    ],
  },
  {
    id: "metodo-scout",
    title: "El Metodo Scout",
    category: "metodo",
    icon: "Users",
    eyebrow: "Aprender en equipo",
    summary: "Propuesta de aventura en pequenos grupos mediante el Sistema de Patrullas.",
    paragraphs: [
      "El metodo propone aprender haciendo, en comunidad y con responsabilidades reales.",
      "Cada joven aprende a trabajar, compartir y relacionarse con otros en una pequena comunidad a su medida.",
      "El sistema de equipos organiza la vida grupal y sostiene la estructura de cada seccion del Grupo Scout.",
    ],
  },
  {
    id: "sistema-patrullas",
    title: "El Sistema de Patrullas",
    category: "metodo",
    icon: "Flag",
    eyebrow: "Organizacion educativa",
    summary: "Elemento central del metodo para desarrollar autonomia y responsabilidad.",
    paragraphs: [
      "El objetivo principal es conceder responsabilidad real al mayor numero posible de muchachos.",
      "Cada integrante asume un rol definido para el bienestar de su patrulla y de la tropa.",
      "Generalmente organiza pequenos equipos de seis u ocho jovenes con un guia que coordina actividades.",
    ],
    note: "Publicado por Editorial Scout Interamericana, edicion 1977 (72 paginas).",
  },
  {
    id: "escultismo-para-muchachos",
    title: "Escultismo para Muchachos",
    category: "obras",
    icon: "BookOpen",
    eyebrow: "Texto fundacional",
    summary: "Manual publicado en 1908: base doctrinal y practica del movimiento.",
    paragraphs: [
      "Scouting for Boys fue publicado por primera vez en Londres en 1908.",
      "Es uno de los libros mas vendidos y traducidos del siglo XX.",
      "Invita a los jovenes a ser protagonistas de sus actividades, con foco en responsabilidad, familia y naturaleza.",
    ],
    note: '"Yo me imagino que todo muchacho desea ayudar a su pais... Un medio facil de conseguirlo es hacerse scout." - Sir Baden-Powell.',
  },
  {
    id: "primeros-cuatro-meses",
    title: "Los Primeros Cuatro Meses de una Tropa Scout",
    category: "biblioteca",
    icon: "Library",
    eyebrow: "Archivo bibliografico",
    summary: "Segunda edicion (1981), impreso en Costa Rica, 49 paginas.",
    paragraphs: [
      "Publicado por Editorial Scout Interamericana.",
      "Firmado por Patricia Lodigiani (7-SET-1987).",
      "En custodia por Leopoldo Lecour (ABR-2022).",
    ],
  },
  {
    id: "manual-jefe-tropa",
    title: "Manual para el Jefe de Tropa y sus Ayudantes",
    category: "biblioteca",
    icon: "FileText",
    eyebrow: "Archivo bibliografico",
    summary: "Cuarta edicion, noviembre 1981, 278 paginas.",
    paragraphs: [
      "Publicado por Editorial Scout Interamericana e impreso en Costa Rica.",
      "Manual forrado en plastico transparente, en buen estado.",
      "Firmado por Patricia Lodigiani (7-SET-1987).",
      "En custodia por Leopoldo Lecour (ABR-2022).",
    ],
  },
  {
    id: "ciudadanos-del-manana",
    title: "Manual para Scouts - Ciudadanos del Manana",
    category: "biblioteca",
    icon: "BookOpen",
    eyebrow: "Archivo bibliografico",
    summary: "Octava edicion, 1973, 562 paginas.",
    paragraphs: [
      "Guia para la diversion, la aventura y el servicio comunitario.",
      "Fue entregado como premio a Miguel Alonso (patrulla BUFFEL), ganadora de COMORISCO 1975.",
      "Donado por VCS (ANBSU), firmado por Josefina Hernan de Bordaberry.",
      "En custodia por Leopoldo Lecour (ABR-2022).",
    ],
  },
  {
    id: "libro-selva",
    title: "El Libro de la Selva",
    category: "mistica",
    icon: "Flame",
    eyebrow: "Mistica de manada",
    summary: "Publicado en 1894. Referencia simbolica para lobatos.",
    paragraphs: [
      "La obra aporta historias con lecciones morales a traves de personajes de la selva india.",
      "Las historias de Mowgli en la manada de Seonee inspiran la mistica usada en lobatos.",
      "Bandar-Log representa conductas opuestas a los valores que la manada transmite.",
    ],
    bullets: [
      "Nombres frecuentes en mistica: Akela, Lobo Gris, Baloo, Chil, Hathi",
      "Tambien: Bagheera, Raksha, Kaa, Riki Tiki Tavi",
      "Mowgli y Shere-Khan no se usan en la mistica de manada",
    ],
  },
];

function loadTopicsLocal(): Topic[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Error loading topics:", e);
  }
  return defaultTopics;
}

function saveTopicsLocal(topics: Topic[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(topics));
  } catch (e) {
    console.error("Error saving topics:", e);
  }
}

const adminEmails = (import.meta.env.VITE_GALLERY_ADMIN_EMAILS || "")
  .split(",")
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);

function checkIsAdmin(user: any): boolean {
  if (!user) return false;
  const email = user?.email?.toLowerCase();
  const appRole = user && "role" in user ? (user.role as string)?.toLowerCase() : "";
  const rolAdulto = user && "rol_adulto" in user ? (user.rol_adulto as string)?.toLowerCase() : undefined;
  return (
    appRole === "admin" ||
    appRole === "mod" ||
    rolAdulto === "admin" ||
    rolAdulto === "mod" ||
    (!!email && adminEmails.includes(email))
  );
}

const CATEGORIES: Array<{ key: "all" | TopicCategory; label: string }> = [
  { key: "all", label: "Explorar todo" },
  { key: "referentes", label: "Referentes" },
  { key: "metodo", label: "Método" },
  { key: "obras", label: "Obras" },
  { key: "biblioteca", label: "Biblioteca" },
  { key: "mistica", label: "Mística" },
];

const Scoutpedia = () => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeCategory, setActiveCategory] = useState<"all" | TopicCategory>("all");
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const { user } = useUser();
  const isAdmin = checkIsAdmin(user) && !loadFailed;
  const isSupabaseMode = MODE === "supabase";

  useEffect(() => {
    async function loadTopicsData() {
      if (isSupabaseMode) {
        try {
          const { data, error } = await (supabase as any)
            .from("scoutpedia_topics")
            .select("*");
          
          if (error) {
            console.error("Error loading scoutpedia_topics:", error);
            setLoadFailed(true);
            setTopics(defaultTopics);
          } else {
            setLoadFailed(false);
            const mapped = ((data ?? []) as any[]).map((row) => ({
              ...row,
              paragraphs: Array.isArray(row.paragraphs) ? row.paragraphs : [],
              bullets: Array.isArray(row.bullets) ? row.bullets : [],
            }));
            setTopics(mapped as Topic[]);
          }
        } catch (e) {
          console.error("Error:", e);
          setLoadFailed(true);
          setTopics(defaultTopics);
        }
      } else {
        const loaded = loadTopicsLocal();
        setTopics(loaded);
      }
    }

    loadTopicsData();
  }, [isSupabaseMode]);

  const filteredTopics = useMemo(() => {
    return activeCategory === "all" 
      ? topics 
      : topics.filter((t) => t.category === activeCategory);
  }, [topics, activeCategory]);

  const activeTopic = filteredTopics.find((t) => t.id === expandedTopicId) ?? filteredTopics[0];

  const handleAdd = useCallback(async () => {
    const newId = `topic-${Date.now()}`;
    const newTopic: Topic = {
      id: newId,
      title: "Nuevo tema",
      category: "referentes",
      icon: "BookOpen",
      eyebrow: "Nuevo",
      summary: "Descripcion del nuevo tema",
      paragraphs: ["Parrafo de ejemplo"],
    };

    if (isSupabaseMode) {
      try {
        const { error } = await (supabase as any)
          .from("scoutpedia_topics")
          .insert({ ...newTopic, updated_at: new Date().toISOString() });
        
        if (error) {
          console.error("Error adding topic:", error);
          return;
        }
        
        setTopics((prev) => [...prev, newTopic]);
      } catch (e) {
        console.error("Error:", e);
      }
    } else {
      setTopics((prev) => {
        const updated = [...prev, newTopic];
        saveTopicsLocal(updated);
        return updated;
      });
    }
    
    setExpandedTopicId(newId);
  }, [isSupabaseMode]);

  const handleDelete = useCallback(async (id: string) => {
    if (isSupabaseMode) {
      try {
        const { error } = await (supabase as any)
          .from("scoutpedia_topics")
          .delete()
          .eq("id", id);
        
        if (error) {
          console.error("Error deleting topic:", error);
          return;
        }
        
        setTopics((prev) => prev.filter((t) => t.id !== id));
      } catch (e) {
        console.error("Error:", e);
      }
    } else {
      setTopics((prev) => {
        const updated = prev.filter((t) => t.id !== id);
        saveTopicsLocal(updated);
        return updated;
      });
    }
    
    if (expandedTopicId === id) {
      setExpandedTopicId(null);
    }
  }, [isSupabaseMode, expandedTopicId]);

  const handleReset = useCallback(async () => {
    if (isSupabaseMode) {
      try {
        await (supabase as any).from("scoutpedia_topics").delete().neq("id", "");
        const { error } = await (supabase as any).from("scoutpedia_topics").insert(
          defaultTopics.map((t) => ({ ...t, updated_at: new Date().toISOString() }))
        );
        if (error) console.error("Error resetting:", error);
        setTopics(defaultTopics);
      } catch (e) {
        console.error("Error:", e);
      }
    } else {
      saveTopicsLocal(defaultTopics);
      setTopics(defaultTopics);
    }
  }, [isSupabaseMode]);

  return (
    <PageGridBackground className="ng-public-community ng-scoutpedia-page">
      {/* Hero Section */}
      <section className="ng-scoutpedia-cover" aria-labelledby="scoutpedia-title">
        <p className="ng-kicker"><BookOpen aria-hidden="true" /> Archivo <span aria-hidden="true">/</span> Scoutpedia</p>
        <h1 id="scoutpedia-title">Scoutpedia</h1>
        <p>Diccionario vivo de personas, obras y conceptos del Grupo Séptimo.</p>
        {loadFailed && <p role="status" className="ng-scoutpedia-load-note">No pudimos cargar las últimas actualizaciones. Mostramos el contenido de referencia.</p>}
      </section>

      {/* Content Section */}
      <section className="ng-scoutpedia-content" aria-label="Índice de Scoutpedia">
          {/* Category Tabs */}
          <div className="ng-scoutpedia-toolbar">
            <nav className="ng-scoutpedia-categories" aria-label="Categorías de Scoutpedia">
                {CATEGORIES.map((cat) => (
                  <button
                    type="button"
                    key={cat.key}
                    onClick={() => setActiveCategory(cat.key)}
                    aria-pressed={activeCategory === cat.key}
                    className={activeCategory === cat.key ? "is-active" : undefined}
                  >
                    {cat.label}
                  </button>
                ))}
            </nav>
            {isAdmin && (
              <div className="ng-scoutpedia-admin-actions">
                <Button size="sm" variant="outline" onClick={handleAdd}><Plus aria-hidden="true" />Nuevo</Button>
                <Button size="sm" variant="outline" onClick={handleReset}>Reset</Button>
              </div>
            )}
          </div>

          {/* Topic index and reading pane */}
          <div className="ng-scoutpedia-layout">
            {/* Left Column - Topic List */}
            <nav className="ng-scoutpedia-index" aria-label="Temas de Scoutpedia">
              {filteredTopics.map((topic, index) => {
                const Icon = iconMap[topic.icon] || BookOpen;
                const isExpanded = expandedTopicId === topic.id;
                
                return (
                  <div
                    key={topic.id}
                    className={`ng-scoutpedia-entry ${isExpanded ? "is-active" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                      aria-expanded={isExpanded}
                      className="ng-scoutpedia-entry-button"
                    >
                      <span className="ng-scoutpedia-entry-number">{String(index + 1).padStart(2, "0")}</span>
                      <Icon aria-hidden="true" />
                      <span className="ng-scoutpedia-entry-copy">
                        <small>{topic.eyebrow}</small>
                        <strong>{topic.title}</strong>
                        <span>{topic.summary}</span>
                      </span>
                      <span className="ng-scoutpedia-entry-expand" aria-hidden="true">
                        <ChevronDown />
                      </span>
                    </button>
                    {isAdmin && (
                      <button
                        aria-label={`Eliminar ${topic.title}`}
                        onClick={() => handleDelete(topic.id)}
                        className="ng-scoutpedia-delete"
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Right Column - Content */}
            <div className="ng-scoutpedia-reading">
              {activeTopic ? (
                <Reveal>
                  <article className="ng-scoutpedia-article">
                    <header>
                      <div className="ng-scoutpedia-article-icon">
                        {(() => {
                          const Icon = iconMap[activeTopic.icon] || BookOpen;
                          return <Icon className="h-8 w-8 text-primary" />;
                        })()}
                      </div>
                      <div>
                        <p>
                          Profundizando
                        </p>
                        <h2>
                          {activeTopic.title}
                        </h2>
                      </div>
                    </header>

                    <div className="ng-scoutpedia-article-body">
                      {activeTopic.paragraphs.map((paragraph, idx) => (
                        <p key={idx}>
                          {paragraph}
                        </p>
                      ))}

                      {activeTopic.bullets && activeTopic.bullets.length > 0 && (
                        <ul className="ng-scoutpedia-bullets">
                          {activeTopic.bullets.map((bullet, idx) => (
                            <li key={idx}>
                              <span aria-hidden="true">→</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {activeTopic.note && (
                        <div className="ng-scoutpedia-note">
                          <p>
                            {activeTopic.note}
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                </Reveal>
              ) : (
                <div className="ng-scoutpedia-empty">
                  <BookOpen aria-hidden="true" />
                  <p>Seleccioná un tema para ver el contenido</p>
                </div>
              )}
            </div>
          </div>
      </section>

      <NovedadesRecientes />
    </PageGridBackground>
  );
};

export default Scoutpedia;
