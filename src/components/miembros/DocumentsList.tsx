import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2, AlertCircle, File } from "lucide-react";
import type { MiembroRama } from "@/lib/member-auth";
import { useRamaDocuments } from "@/hooks/useRamaDocuments";

interface DocumentsListProps {
  rama: MiembroRama;
}

export function DocumentsList({ rama }: DocumentsListProps) {
  const { documents, isLoading, error, getDownloadUrl } = useRamaDocuments(rama);
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (docId: string) => {
    try {
      setDownloading(docId);
      const url = await getDownloadUrl(docId);
      window.open(url, "_blank");
    } catch (err) {
      console.error("Error downloading document:", err);
      alert("Error al descargar documento");
    } finally {
      setDownloading(null);
    }
  };

  if (isLoading) {
    return (
      <p className="ng-surface__state" role="status">
        <Loader2 className="animate-spin" aria-hidden="true" />
        Cargando documentos...
      </p>
    );
  }

  if (error) {
    return (
      <div className="ng-surface__state ng-surface__state--error" role="alert">
        <AlertCircle aria-hidden="true" />
        <span>{error}</span>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <p className="ng-surface__state">No hay documentos disponibles aún.</p>
    );
  }

  return (
    <ul className="ng-file">
      {documents.map((doc, index) => (
        <li key={doc.id} className="ng-file__row">
          <span className="ng-file__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div className="ng-file__main">
            <span className="ng-file__icon"><File aria-hidden="true" /></span>
            <div className="ng-file__copy">
              <p className="ng-file__name">{doc.nombre}</p>
              <p className="ng-file__meta">
                {(doc.tamaño / 1024 / 1024).toFixed(2)} MB · {new Date(doc.created_at).toLocaleDateString("es-AR")}
              </p>
            </div>
          </div>
          <div className="ng-file__actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload(doc.id)}
              disabled={downloading === doc.id}
              aria-label={`Abrir ${doc.nombre}`}
            >
              {downloading === doc.id ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {downloading === doc.id ? "Descargando" : "Abrir"}
              </span>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
