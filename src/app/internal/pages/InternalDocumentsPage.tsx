import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InternalPageHeader } from "@/app/internal/components/InternalPageHeader";
import { DocumentsList } from "@/components/miembros/DocumentsList";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { ramaConfig } from "@/app/internal/rama-storage";
import type { MiembroRama } from "@/lib/member-auth";

export default function InternalDocumentsPage() {
  const { session } = useMemberAuth();
  const initialRama = session?.rama ?? "lobatos";
  const allowedRamas = session?.allowedRamas?.length ? session.allowedRamas : [initialRama];
  const [activeRama, setActiveRama] = useState<MiembroRama>(initialRama);

  if (!session) return null;

  return (
    <section className="ng-internal-documents mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <InternalPageHeader
        eyebrow="Centro documental"
        title="Documentos internos"
        description="Accede al material compartido por cada unidad sin salir de la plataforma interna."
        meta={<Badge variant="outline">Unidad: {ramaConfig[activeRama].titulo}</Badge>}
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

      <div className="ng-surface">
        <header className="ng-surface__head">
          <div className="ng-surface__head-copy">
            <p className="ng-surface__eyebrow">Archivo de la unidad</p>
            <h2 className="ng-surface__title">Documentos de {ramaConfig[activeRama].titulo}</h2>
            <p className="ng-surface__hint">Abre o descarga los archivos compartidos por tu equipo educativo.</p>
          </div>
        </header>
        <DocumentsList rama={activeRama} />
      </div>
    </section>
  );
}
