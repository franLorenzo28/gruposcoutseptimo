import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, FolderOpen, Megaphone, MessageCircle, Users, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InternalPageHeader } from "@/app/internal/components/InternalPageHeader";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { getUpcomingRamaEvents, ramaConfig, readRamaEvents } from "@/app/internal/rama-storage";
import { formatEventDate } from "@/lib/event-dates";
import { NewsPopup } from "@/components/layout/NewsPopup";
import { isLocalBackend } from "@/lib/backend";

const shortcuts = [
  { to: "/interno/anuncios", title: "Anuncios", description: "Avisos de tu unidad", icon: Megaphone },
  { to: "/interno/mensajes", title: "Mensajes", description: "Tus conversaciones", icon: MessageCircle },
  { to: "/interno/documentos", title: "Documentos", description: "Materiales del grupo", icon: FolderOpen },
  { to: "/interno/usuarios", title: "Comunidad", description: "Miembros del Séptimo", icon: Users },
  { to: "/interno/galeria", title: "Galería", description: "Fotos de nuestras actividades", icon: Images },
  { to: "/interno/agenda", title: "Agenda", description: "Todos los encuentros", icon: CalendarDays },
];
const resources = [
  { to: "/interno/narrativas", title: "Narrativas" },
  { to: "/interno/capsula-tiempo", title: "Cápsula del tiempo" },
  { to: "/interno/am-lagerfeuer", title: "Am Lagerfeuer" },
  { to: "/interno/jamborees", title: "Jamborees" },
];
const moduleLinks = [
  { to: "/interno/planificacion", title: "Planificación" },
  { to: "/interno/formularios", title: "Formularios" },
  { to: "/interno/biblioteca", title: "Biblioteca" },
  { to: "/interno/subidas", title: "Progresión personal" },
];

export default function InternalDashboardPage() {
  const { session } = useMemberAuth();
  if (!session) return null;
  const allowedRamas = session.allowedRamas?.length ? session.allowedRamas : [session.rama];
  const primaryRama = ramaConfig[session.rama];
  const events = getUpcomingRamaEvents(readRamaEvents(session.rama));
  const localBackend = isLocalBackend();
  return (
    <section className="ng-internal-dashboard mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-10">
      <InternalPageHeader eyebrow="Tu espacio en el Séptimo" title={`Hola, ${session.nombre.split(" ")[0]}`} description="Tu unidad, los próximos encuentros y lo que necesitas para participar."
        meta={<Button asChild><Link to={`/interno/unidades/${session.rama}`}>Mi unidad · {primaryRama.titulo}<ArrowRight aria-hidden="true" /></Link></Button>} />
      <div className="ng-dashboard-workspace">
        <section className="ng-dashboard-agenda" aria-labelledby="upcoming-events">
          <div className="ng-dashboard-section-heading"><div><p>En la ruta</p><h2 id="upcoming-events">Próximos eventos</h2></div><Button asChild variant="outline" size="sm"><Link to="/interno/agenda">Ver agenda<ArrowRight aria-hidden="true" /></Link></Button></div>
          <p className="ng-dashboard-note">Esta agenda se guarda en este navegador y todavía no se comparte automáticamente.</p>
          {events.length ? <ol className="ng-dashboard-event-list">
            {events.slice(0, 3).map((event, index) => <li key={event.id}>
              <span className="ng-dashboard-event-index">0{index + 1}</span>
              <div><time dateTime={event.fecha}>{formatEventDate(event.fecha)}{event.hora ? ` · ${event.hora}` : ""}</time><h3>{event.titulo}</h3>{event.lugar && <p>{event.lugar}</p>}</div>
            </li>)}
          </ol> : <p className="ng-dashboard-empty">Todavía no hay próximos encuentros en la agenda de {primaryRama.titulo}. Consulta los anuncios de tu unidad para conocer las novedades.</p>}
        </section>
        <aside className="ng-dashboard-unit">
          <p>Tu unidad</p>
          <h2>{primaryRama.titulo}</h2>
          <Link to={`/interno/unidades/${session.rama}`}>Abrir espacio de unidad<ArrowRight aria-hidden="true" /></Link>
          {allowedRamas.length > 1 ? <div className="ng-dashboard-other-units"><h3>También participás en</h3>{allowedRamas.filter(rama => rama !== session.rama).map(rama => <Button key={rama} asChild variant="outline"><Link to={`/interno/unidades/${rama}`}>{ramaConfig[rama].titulo}</Link></Button>)}</div> : null}
        </aside>
      </div>
      <section className="ng-dashboard-tools" aria-labelledby="daily-tools">
        <div className="ng-dashboard-section-heading"><div><p>Acceso directo</p><h2 id="daily-tools">Lo que necesitás hoy</h2></div></div>
        <ol>{shortcuts.map(({ to, title, description, icon: Icon }, index) => <li key={to}><Link to={to}><span className="ng-dashboard-tool-index">0{index + 1}</span><Icon aria-hidden="true" /><span className="ng-dashboard-tool-copy"><strong>{title}</strong><small>{description}</small></span><ArrowRight className="ng-dashboard-tool-arrow" aria-hidden="true" /></Link></li>)}</ol>
      </section>
      <NewsPopup />
      <details className="ng-dashboard-resources">
        <summary>Más recursos e historia del grupo</summary>
        <nav aria-label="Recursos e historia">{resources.map(item => <Button key={item.to} asChild variant="outline"><Link to={item.to}>{item.title}</Link></Button>)}</nav>
        <p>{localBackend ? "Planificación usa esta agenda local; Formularios, Biblioteca y Progresión personal requieren Supabase." : "Herramientas de la unidad"}</p>
        <nav aria-label="Herramientas de la unidad">{moduleLinks.map(item => <Button key={item.to} asChild variant="ghost" size="sm"><Link to={item.to}>{item.title}</Link></Button>)}</nav>
      </details>
    </section>
  );
}

