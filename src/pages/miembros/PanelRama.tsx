import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useMemberAuth } from "@/context/MemberAuthContext";
import type { MiembroRama } from "@/lib/member-auth";
import {
  AlertTriangle,
  Calendar,
  Clock3,
  FileText,
  Image,
  Info,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { PageGridBackground } from "@/components/PageGridBackground";
import { RamaAdminSection } from "@/components/miembros/RamaAdminSection";
import { AdminDocuments } from "@/components/miembros/AdminDocuments";
import { DocumentsList } from "@/components/miembros/DocumentsList";
import { getCurrentUserAdminAccess } from "@/lib/admin-permissions";
import { RamaBroadcastChannel } from "@/components/miembros/RamaBroadcastChannel";
import {
  getDefaultRamaContent,
  getUpcomingRamaEvents,
  ramaConfig,
  readRamaContent,
  readRamaEvents,
  writeRamaContent,
  writeRamaEvents,
  type RamaPanelEvent,
} from "@/app/internal/rama-storage";

export default function PanelRama({ rama }: { rama: MiembroRama }) {
  const { session, logout } = useMemberAuth();
  const [searchParams] = useSearchParams();
  const denied = searchParams.get("acceso") === "denegado";
  const config = ramaConfig[rama];
  const allowedRamas = session?.allowedRamas?.length
    ? session.allowedRamas
    : session?.rama
      ? [session.rama]
      : [];
  const isRamaAdmin = !!session?.isRamaAdmin && allowedRamas.includes(rama);
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(false);
  const defaultRamaContent = getDefaultRamaContent(rama);

  const [ramaContent, setRamaContent] = useState(() => {
    return readRamaContent(rama);
  });

  const [eventos, setEventos] = useState<RamaPanelEvent[]>(() => {
    return readRamaEvents(rama);
  });

  useEffect(() => {
    setRamaContent(readRamaContent(rama));
    setEventos(readRamaEvents(rama));
  }, [rama, defaultRamaContent]);

  useEffect(() => {
    let active = true;
    void getCurrentUserAdminAccess().then((access) => {
      if (active) setIsGlobalAdmin(access.isSuperAdmin || access.isMod);
    }).catch(() => {
      if (active) setIsGlobalAdmin(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    writeRamaContent(rama, ramaContent);
  }, [ramaContent, rama]);

  useEffect(() => {
    writeRamaEvents(rama, eventos);
  }, [eventos, rama]);

  const eventosProximos = useMemo(() => getUpcomingRamaEvents(eventos), [eventos]);

  const handleSaveContent = (newContent: typeof ramaContent) => {
    setRamaContent(newContent);
  };

  const handleAddEvent = (
    eventData: Omit<RamaPanelEvent, "id">,
  ) => {
    const newEvent = {
      id: Date.now().toString(),
      ...eventData,
    };
    setEventos((prev) => [...prev, newEvent]);
  };

  const handleUpdateEvent = (
    eventId: string,
    eventData: Omit<RamaPanelEvent, "id">,
  ) => {
    setEventos((prev) =>
      prev.map((event) =>
        event.id === eventId ? { ...event, ...eventData } : event,
      ),
    );
  };

  const handleDeleteEvent = (eventId: string) => {
    setEventos((prev) => prev.filter((event) => event.id !== eventId));
  };

  const nextEvent = eventosProximos[0] ?? null;
  const quickStats = [
    {
      label: "Proximos eventos",
      value: String(eventosProximos.length),
      detail: nextEvent ? "Agenda activa" : "Sin agenda cargada",
    },
    {
      label: "Documentos",
      value: "Centro",
      detail: "Todo el material de la unidad",
    },
    {
      label: "Estado",
      value: isRamaAdmin ? "Admin" : "Miembro",
      detail: isRamaAdmin ? "Control operativo habilitado" : "Acceso de consulta",
    },
  ];

  return (
    <PageGridBackground>
      <section className="ng-console container mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <Reveal>
          <header className="ng-console__masthead">
            <div className="ng-console__lede">
              <p className="ng-console__eyebrow">Unidad {config.titulo} · {ramaContent.lema}</p>
              <h1 className="ng-console__title">Centro operativo de {config.titulo}</h1>
              <p className="ng-console__greeting">
                Bienvenido/a, <strong>{session?.nombre}</strong>. Aquí ves el pulso de la unidad, accedes a materiales y ordenas la agenda desde una sola vista.
              </p>
              {denied && (
                <p className="ng-console__denied" role="status">
                  <AlertTriangle aria-hidden="true" />
                  Intentaste acceder a una unidad no permitida para tu perfil.
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/interno">Área de miembros</Link>
                </Button>
                {isRamaAdmin && (
                  <Button asChild variant="secondary" size="sm">
                    <a href="#panel-admin-rama">
                      <Megaphone className="mr-1 h-4 w-4" aria-hidden="true" />
                      Gestión de la unidad
                    </a>
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={logout}>Cerrar sesión</Button>
                {isRamaAdmin && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Educador admin
                  </span>
                )}
              </div>
            </div>
            <dl className="ng-console__register">
              {quickStats.map((item) => (
                <div key={item.label} className="ng-console__stat">
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                  <small>{item.detail}</small>
                </div>
              ))}
            </dl>
          </header>
        </Reveal>

        <section className="ng-console__focus" aria-label="Próximo encuentro">
          <div>
            <p className="ng-console__focus-eyebrow">En foco</p>
            {nextEvent ? (
              <>
                <p className="ng-console__focus-title">{nextEvent.titulo}</p>
                <p className="ng-console__focus-meta">
                  {nextEvent.fecha}
                  {nextEvent.hora ? ` · ${nextEvent.hora}` : ""}
                  {nextEvent.lugar ? ` · ${nextEvent.lugar}` : ""}
                </p>
              </>
            ) : (
              <p className="ng-console__focus-empty">Todavía no hay un próximo encuentro cargado para esta unidad.</p>
            )}
          </div>
          <span className="ng-console__focus-eyebrow">{eventosProximos.length} en agenda</span>
        </section>

        <div className="ng-console__grid">
          <div className="ng-console__main">
            <section className="ng-surface">
              <header className="ng-surface__head">
                <div className="ng-surface__head-copy">
                  <p className="ng-surface__eyebrow"><FileText aria-hidden="true" /> Centro documental</p>
                  <h2 className="ng-surface__title">Materiales de la unidad</h2>
                  <p className="ng-surface__hint">Lectura clara, acceso rápido y gestión ordenada.</p>
                </div>
              </header>
              <DocumentsList rama={rama} />
            </section>

            <RamaBroadcastChannel rama={rama} isRamaAdmin={isRamaAdmin} />
          </div>

          <aside className="ng-console__side">
            <section className="ng-console__block">
              <h2 className="ng-console__block-title"><Calendar aria-hidden="true" /> Reuniones</h2>
              <ul className="ng-console__list">
                {ramaContent.reuniones.map((item: string) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="ng-console__block">
              <h2 className="ng-console__block-title"><Clock3 aria-hidden="true" /> Próximos eventos</h2>
              {eventosProximos.length === 0 ? (
                <p className="ng-surface__hint">Sin eventos próximos publicados.</p>
              ) : (
                <ul className="ng-console__list">
                  {eventosProximos.slice(0, 3).map((evento) => (
                    <li key={evento.id} className="ng-console__agenda-entry">
                      <strong>{evento.titulo}</strong>
                      <span>
                        {evento.fecha}
                        {evento.hora ? ` · ${evento.hora}` : ""}
                        {evento.lugar ? ` · ${evento.lugar}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="ng-console__block">
              <h2 className="ng-console__block-title"><Info aria-hidden="true" /> Información interna</h2>
              <ul className="ng-console__list">
                {ramaContent.info.map((item: string) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {ramaContent.avisos.length > 0 && (
                <ul className="ng-console__list">
                  {ramaContent.avisos.slice(0, 2).map((aviso: string, idx: number) => (
                    <li key={`${idx}-${aviso}`}>
                      <strong>Aviso: </strong>{aviso.substring(0, 90)}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="ng-console__block">
              <h2 className="ng-console__block-title"><Image aria-hidden="true" /> Fotos</h2>
              <p className="ng-surface__hint">
                Próximamente: galería privada por unidad con salidas, campamentos y actividades internas.
              </p>
            </section>
          </aside>
        </div>

        {isRamaAdmin && (
          <div id="panel-admin-rama" className="space-y-5">
            <div className="ng-console__admin">
              <h2 className="ng-console__admin-title">Panel de administración de unidad</h2>
              <p className="ng-console__admin-hint">
                Como educador/a de {config.titulo}, tienes control operativo de contenido, eventos y documentos de tu unidad.
              </p>
            </div>
            <RamaAdminSection
              ramaName={config.titulo}
              rama={rama}
              ramaContent={ramaContent}
              eventos={eventos}
              onSaveContent={handleSaveContent}
              onAddEvent={handleAddEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
            />
          </div>
        )}

        {isGlobalAdmin && !isRamaAdmin && (
          <div id="panel-admin-documentos" className="space-y-5">
            <div className="ng-console__admin">
              <h2 className="ng-console__admin-title">Gestión administrativa de documentos</h2>
              <p className="ng-console__admin-hint">
                Como administrador o moderador puedes eliminar documentos de esta unidad.
              </p>
            </div>
            <AdminDocuments ramaName={config.titulo} rama={rama} />
          </div>
        )}
      </section>
    </PageGridBackground>
  );
}
