import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Calendar,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

interface RamaEvent {
  id: string;
  titulo: string;
  fecha: string;
  hora: string;
  lugar: string;
  descripcion: string;
}

interface AdminEventsProps {
  ramaName: string;
  eventos: RamaEvent[];
  onAddEvent: (event: Omit<RamaEvent, "id">) => void;
  onUpdateEvent: (eventId: string, event: Omit<RamaEvent, "id">) => void;
  onDeleteEvent: (eventId: string) => void;
}

export function AdminEvents({
  ramaName,
  eventos,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
}: AdminEventsProps) {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    titulo: "",
    fecha: "",
    hora: "",
    lugar: "",
    descripcion: "",
  });

  const sortedEvents = useMemo(() => {
    const toTimestamp = (event: RamaEvent) => {
      const iso = `${event.fecha || ""}T${event.hora || "00:00"}:00`;
      const value = new Date(iso).getTime();
      return Number.isFinite(value) ? value : 0;
    };

    return [...eventos].sort((a, b) => toTimestamp(a) - toTimestamp(b));
  }, [eventos]);

  const resetForm = () => {
    setFormData({
      titulo: "",
      fecha: "",
      hora: "",
      lugar: "",
      descripcion: "",
    });
  };

  const handleSubmitEvent = () => {
    if (!formData.titulo || !formData.fecha || !formData.hora) {
      toast({
        title: "Faltan datos",
        description: "Completa titulo, fecha y hora para guardar el evento.",
        variant: "destructive",
      });
      return;
    }

    if (editingId) {
      onUpdateEvent(editingId, formData);
      toast({
        title: "Evento actualizado",
        description: "Los cambios del evento se guardaron correctamente.",
      });
      setEditingId(null);
    } else {
      onAddEvent(formData);
      toast({
        title: "Evento creado",
        description: "Nuevo evento agregado al calendario de unidad.",
      });
    }

    resetForm();
    setIsCreating(false);
  };

  const startCreate = () => {
    setEditingId(null);
    resetForm();
    setIsCreating(true);
  };

  const startEdit = (event: RamaEvent) => {
    setEditingId(event.id);
    setFormData({
      titulo: event.titulo || "",
      fecha: event.fecha || "",
      hora: event.hora || "",
      lugar: event.lugar || "",
      descripcion: event.descripcion || "",
    });
    setIsCreating(true);
  };

  const cancelEdition = () => {
    setEditingId(null);
    resetForm();
    setIsCreating(false);
  };

  const handleDelete = (eventId: string) => {
    if (!window.confirm("Eliminar este evento de la unidad?")) return;
    onDeleteEvent(eventId);
    toast({
      title: "Evento eliminado",
      description: "El evento fue removido del calendario.",
    });
  };

  const isFutureEvent = (event: RamaEvent) => {
    const value = new Date(`${event.fecha}T${event.hora || "00:00"}:00`).getTime();
    return Number.isFinite(value) && value >= Date.now();
  };

  return (
    <section className="ng-surface">
      <header className="ng-surface__head">
        <div className="ng-surface__head-copy">
          <p className="ng-surface__eyebrow"><Calendar aria-hidden="true" /> Editor de agenda</p>
          <h2 className="ng-surface__title">Gestionar eventos</h2>
          <p className="ng-surface__hint">Planifica la agenda y la visibilidad de {ramaName}.</p>
        </div>
        {!isCreating && (
          <div className="ng-surface__actions">
            <Button size="sm" onClick={startCreate}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
              Nuevo evento
            </Button>
          </div>
        )}
      </header>

      {isCreating && (
        <form
          className="ng-bulletin__composer"
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmitEvent();
          }}
        >
          <div>
            <Label htmlFor="evento-titulo" className="ng-desk__label">Título *</Label>
            <Input
              id="evento-titulo"
              type="text"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              placeholder="Ej: Reunión de unidad"
              className="mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="evento-fecha" className="ng-desk__label">Fecha *</Label>
              <Input
                id="evento-fecha"
                type="date"
                value={formData.fecha}
                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="evento-hora" className="ng-desk__label">Hora *</Label>
              <Input
                id="evento-hora"
                type="time"
                value={formData.hora}
                onChange={(e) => setFormData({ ...formData, hora: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="evento-lugar" className="ng-desk__label">Lugar</Label>
            <Input
              id="evento-lugar"
              type="text"
              value={formData.lugar}
              onChange={(e) => setFormData({ ...formData, lugar: e.target.value })}
              placeholder="Ej: Sede Scout"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="evento-descripcion" className="ng-desk__label">Descripción</Label>
            <Textarea
              id="evento-descripcion"
              value={formData.descripcion}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              placeholder="Detalles adicionales del evento"
              rows={2}
              className="mt-1"
            />
          </div>

          <div className="ng-bulletin__composer-bar">
            <Button type="submit">
              {editingId ? (
                <>
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                  Guardar cambios
                </>
              ) : (
                "Crear evento"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={cancelEdition}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {sortedEvents.length > 0 ? (
        <ol className="ng-schedule">
          {sortedEvents.map((evento) => (
            <li key={evento.id} className="ng-schedule__entry">
              <span className="ng-schedule__date">{evento.fecha}</span>
              <div>
                <p className="ng-schedule__title">{evento.titulo}</p>
                <p className="ng-schedule__meta">
                  <Clock aria-hidden="true" />
                  {evento.hora}
                  {evento.lugar ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <MapPin aria-hidden="true" />
                      {evento.lugar}
                    </>
                  ) : null}
                </p>
                {evento.descripcion ? (
                  <p className="ng-schedule__body">{evento.descripcion}</p>
                ) : null}
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(evento)}
                    aria-label={`Editar ${evento.titulo}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Editar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(evento.id)}
                    aria-label={`Eliminar ${evento.titulo}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Eliminar</span>
                  </Button>
                </div>
              </div>
              <span
                className={cn(
                  "ng-schedule__badge",
                  isFutureEvent(evento) && "ng-schedule__badge--next",
                )}
              >
                {isFutureEvent(evento) ? "Próximo" : "Pasado"}
              </span>
            </li>
          ))}
        </ol>
      ) : !isCreating ? (
        <p className="ng-surface__state">No hay eventos programados. Crea el primero.</p>
      ) : null}
    </section>
  );
}
