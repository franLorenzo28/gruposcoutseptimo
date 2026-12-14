import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InternalPageHeader } from "@/app/internal/components/InternalPageHeader";
import { AdminEvents } from "@/components/miembros/AdminEvents";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { cn } from "@/lib/utils";
import {
  getUpcomingRamaEvents,
  ramaConfig,
  readRamaEvents,
  sortRamaEvents,
  writeRamaEvents,
  type RamaPanelEvent,
} from "@/app/internal/rama-storage";
import type { MiembroRama } from "@/lib/member-auth";
import { CalendarDays, Clock3, MapPin } from "lucide-react";

export default function InternalCalendarPage() {
  const { session } = useMemberAuth();
  const initialRama = session?.rama ?? "lobatos";
  const allowedRamas = session?.allowedRamas?.length ? session.allowedRamas : [initialRama];
  const [activeRama, setActiveRama] = useState<MiembroRama>(initialRama);
  const [eventos, setEventos] = useState<RamaPanelEvent[]>([]);

  useEffect(() => {
    setEventos(readRamaEvents(activeRama));
  }, [activeRama]);

  const sortedEvents = useMemo(() => sortRamaEvents(eventos), [eventos]);
  const upcomingEvents = useMemo(() => getUpcomingRamaEvents(eventos), [eventos]);
  const canAdminActiveRama = !!session?.isRamaAdmin && allowedRamas.includes(activeRama);

  if (!session) return null;

  const syncEvents = (nextEvents: RamaPanelEvent[]) => {
    setEventos(nextEvents);
    writeRamaEvents(activeRama, nextEvents);
  };

  const handleAddEvent = (eventData: Omit<RamaPanelEvent, "id">) => {
    syncEvents([
      ...eventos,
      {
        id: Date.now().toString(),
        ...eventData,
      },
    ]);
  };

  const handleUpdateEvent = (eventId: string, eventData: Omit<RamaPanelEvent, "id">) => {
    syncEvents(eventos.map((event) => (event.id === eventId ? { ...event, ...eventData } : event)));
  };

  const handleDeleteEvent = (eventId: string) => {
    syncEvents(eventos.filter((event) => event.id !== eventId));
  };

  return (
    <section className="ng-internal-calendar mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <InternalPageHeader
        eyebrow="Agenda interna"
        title="Calendario operativo"
        description="Revisa y gestiona los encuentros de tu unidad. Por ahora esta agenda se guarda solo en este navegador."
        meta={
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="rounded-full bg-background/80">
              Rama activa: {ramaConfig[activeRama].titulo}
            </Badge>
            <Badge variant="outline" className="rounded-full bg-background/80">
              Próximos: {upcomingEvents.length}
            </Badge>
          </div>
        }
      />

      <div className="ng-internal-filter-tabs flex flex-wrap gap-2" role="tablist" aria-label="Seleccionar unidad">
        {allowedRamas.map((rama) => (
          <Button
            key={rama}
            type="button"
            role="tab"
            aria-pressed={activeRama === rama}
            variant={activeRama === rama ? "default" : "outline"}
            onClick={() => setActiveRama(rama)}
          >
            {ramaConfig[rama].titulo}
          </Button>
        ))}
      </div>

      <div className="ng-internal-calendar-layout grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="ng-surface">
          <header className="ng-surface__head">
            <div className="ng-surface__head-copy">
              <p className="ng-surface__eyebrow"><CalendarDays aria-hidden="true" /> Agenda de la unidad</p>
              <h2 className="ng-surface__title">Encuentros de {ramaConfig[activeRama].titulo}</h2>
              <p className="ng-surface__hint">
                {upcomingEvents.length > 0
                  ? `${upcomingEvents.length} encuentro${upcomingEvents.length === 1 ? "" : "s"} por venir en esta unidad.`
                  : "Aún no hay encuentros próximos cargados para esta unidad."}
              </p>
            </div>
          </header>
          {sortedEvents.length === 0 ? (
            <p className="ng-surface__state">No hay eventos cargados para esta unidad.</p>
          ) : (
            <ol className="ng-schedule">
              {sortedEvents.map((event) => {
                const isNext = upcomingEvents.some((item) => item.id === event.id);
                return (
                  <li key={event.id} className={cn("ng-schedule__entry", isNext && "ng-schedule__entry--next")}>
                    <span className="ng-schedule__date">{event.fecha}</span>
                    <div>
                      <p className="ng-schedule__title">{event.titulo}</p>
                      <p className="ng-schedule__meta">
                        <Clock3 aria-hidden="true" />
                        {event.fecha}{event.hora ? ` · ${event.hora}` : ""}
                        {event.lugar ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <MapPin aria-hidden="true" />
                            {event.lugar}
                          </>
                        ) : null}
                      </p>
                      {event.descripcion ? <p className="ng-schedule__body">{event.descripcion}</p> : null}
                    </div>
                    <span className="ng-schedule__badge">{isNext ? "Próximo" : "Histórico"}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {canAdminActiveRama ? (
          <AdminEvents
            ramaName={ramaConfig[activeRama].titulo}
            eventos={eventos}
            onAddEvent={handleAddEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        ) : (
          <div className="ng-surface">
            <header className="ng-surface__head">
              <div className="ng-surface__head-copy">
                <p className="ng-surface__eyebrow">Permisos de edición</p>
                <h2 className="ng-surface__title">Agenda en modo lectura</h2>
              </div>
            </header>
            <p className="ng-surface__hint">
              Tu perfil tiene acceso de lectura para la agenda de {ramaConfig[activeRama].titulo}. La edición de eventos queda reservada al equipo educativo habilitado.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
