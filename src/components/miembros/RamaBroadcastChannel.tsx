import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Loader2, Megaphone, RefreshCw, Trash2 } from "lucide-react";
import type { MiembroRama } from "@/lib/member-auth";
import { deleteRamaBroadcast, listRamaBroadcast, publishRamaBroadcast } from "@/lib/rama-difusion";
import { useToast } from "@/hooks/use-toast";

interface RamaBroadcastChannelProps {
  rama: MiembroRama;
  isRamaAdmin: boolean;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-UY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RamaBroadcastChannel({
  rama,
  isRamaAdmin,
}: RamaBroadcastChannelProps) {
  const { toast } = useToast();
  const [draft, setDraft] = useState("");

  const broadcastQuery = useQuery({
    queryKey: ["rama-broadcast", rama],
    queryFn: () => listRamaBroadcast(rama),
    staleTime: 5_000,
    refetchInterval: 10_000,
  });

  const publishMutation = useMutation({
    mutationFn: (content: string) => publishRamaBroadcast(rama, content),
    onSuccess: () => {
      setDraft("");
      broadcastQuery.refetch();
      toast({
        title: "Difusion enviada",
        description: "El mensaje ya esta visible para toda la unidad.",
      });
    },
    onError: (error: unknown) => {
      const description =
        error instanceof Error
          ? error.message
          : "No se pudo publicar el mensaje de difusion";
      toast({
        title: "Error",
        description,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (messageId: string) => deleteRamaBroadcast(rama, messageId),
    onSuccess: () => {
      broadcastQuery.refetch();
      toast({
        title: "Mensaje eliminado",
        description: "La difusion fue borrada para la unidad.",
      });
    },
    onError: (error: unknown) => {
      const description =
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el mensaje de difusion";
      toast({
        title: "Error",
        description,
        variant: "destructive",
      });
    },
  });

  const handlePublish = () => {
    const content = draft.trim();
    if (!content) return;
    publishMutation.mutate(content);
  };

  return (
    <section className="ng-surface ng-bulletin" aria-labelledby="ng-bulletin-title">
      <header className="ng-surface__head">
        <div className="ng-surface__head-copy">
          <p className="ng-surface__eyebrow"><Megaphone aria-hidden="true" /> Canal de difusión</p>
          <h2 id="ng-bulletin-title" className="ng-surface__title">Avisos de la unidad</h2>
          <p className="ng-surface__hint">
            {isRamaAdmin
              ? "Como educador/a, puedes publicar avisos para toda la unidad."
              : "Solo lectura: aquí verás avisos oficiales de tu equipo educativo."}
          </p>
        </div>
        <div className="ng-surface__actions">
          <Button
            size="sm"
            variant="outline"
            onClick={() => broadcastQuery.refetch()}
            disabled={broadcastQuery.isFetching}
            aria-label="Actualizar difusión"
          >
            {broadcastQuery.isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            Actualizar
          </Button>
        </div>
      </header>

      {isRamaAdmin && (
        <div className="ng-bulletin__composer">
          <label htmlFor="ng-bulletin-draft" className="ng-desk__label">Redactar aviso</label>
          <textarea
            id="ng-bulletin-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Escribe un aviso para toda la unidad..."
            maxLength={2000}
          />
          <div className="ng-bulletin__composer-bar">
            <span className="ng-bulletin__counter">{draft.length}/2000</span>
            <Button onClick={handlePublish} disabled={publishMutation.isPending || !draft.trim()}>
              {publishMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Enviando...
                </>
              ) : (
                "Publicar aviso"
              )}
            </Button>
          </div>
        </div>
      )}

      {broadcastQuery.isLoading ? (
        <p className="ng-surface__state" role="status">
          <Loader2 className="animate-spin" aria-hidden="true" />
          Cargando difusión...
        </p>
      ) : (broadcastQuery.data || []).length === 0 ? (
        <p className="ng-surface__state">Aún no hay mensajes de difusión para esta unidad.</p>
      ) : (
        <ol className="ng-bulletin__entries">
          {(broadcastQuery.data || []).map((message, index) => {
            const author =
              message.nombre_completo ||
              (message.username ? `@${message.username}` : "Educador/a");
            return (
              <li key={message.id} className="ng-bulletin__entry">
                <span className="ng-bulletin__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <p className="ng-bulletin__body">{message.content}</p>
                  <p className="ng-bulletin__meta">{author} · {formatDateTime(message.created_at)}</p>
                </div>
                {isRamaAdmin ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => deleteMutation.mutate(message.id)}
                    disabled={deleteMutation.isPending}
                    title="Eliminar mensaje"
                    aria-label="Eliminar mensaje"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : <span aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
