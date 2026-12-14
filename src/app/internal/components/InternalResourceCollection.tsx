import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InternalPageHeader } from "@/app/internal/components/InternalPageHeader";
import { ModulePending } from "@/app/internal/components/ModulePending";
import { ramaConfig } from "@/app/internal/rama-storage";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { isLocalBackend } from "@/lib/backend";
import { deleteDocumento, formatFileSize, getDocumentoDownloadUrl, listDocumentos, uploadDocumento, type DocumentCategory, type Documento } from "@/lib/documentos";
import { startFileDownload } from "@/lib/file-download";
import type { MiembroRama } from "@/lib/member-auth";

type Props = {
  title: string;
  description: string;
  category: Extract<DocumentCategory, "formulario" | "biblioteca">;
};

const allowedMimeTypes = new Set([
  "application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg", "image/png", "image/webp", "text/plain", "text/csv", "application/zip",
]);

export function InternalResourceCollection({ title, description, category }: Props) {
  const { session } = useMemberAuth();
  const [activeRama, setActiveRama] = useState<MiembroRama>(session?.rama ?? "lobatos");
  const [documents, setDocuments] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [failedDownload, setFailedDownload] = useState<Documento | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const localBackend = isLocalBackend();
  const allowedRamas = session?.allowedRamas?.length ? session.allowedRamas : session ? [session.rama] : [];
  const canPublish = !!session?.isRamaAdmin && allowedRamas.includes(activeRama);

  const refresh = useCallback(async () => {
    if (localBackend) return;
    setLoading(true);
    setError(null);
    setFailedDownload(null);
    try {
      setDocuments(await listDocumentos(activeRama, category));
    } catch {
      setError("No pudimos cargar los archivos. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }, [activeRama, category, localBackend]);

  useEffect(() => { void refresh(); }, [refresh]);

  if (!session) return null;
  if (localBackend) return <ModulePending title={title} description="Esta colección estará disponible en la plataforma conectada a Supabase." />;

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    const invalid = files.find((file) => !allowedMimeTypes.has(file.type) || file.size === 0 || file.size > 50 * 1024 * 1024);
    if (invalid) {
      setError(`Revisa ${invalid.name}: admite PDF, documentos, imágenes y ZIP de hasta 50 MB.`);
      return;
    }
    setBusy(true);
    setError(null);
    setFailedDownload(null);
    try {
      for (const file of files) await uploadDocumento(activeRama, file, category);
      await refresh();
    } catch {
      await refresh();
      setError("No pudimos publicar todos los archivos. Revisa la lista y vuelve a intentar los que falten.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (document: Documento) => {
    setError(null);
    setDownloadingId(document.id);
    try {
      const url = await getDocumentoDownloadUrl(activeRama, document.id);
      startFileDownload(url);
      setFailedDownload(null);
    } catch {
      setError("No pudimos descargar el archivo. Intenta de nuevo.");
      setFailedDownload(document);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (document: Documento) => {
    if (!window.confirm(`¿Eliminar ${document.nombre}?`)) return;
    setBusy(true);
    setError(null);
    setFailedDownload(null);
    try {
      await deleteDocumento(activeRama, document.id);
      await refresh();
    } catch {
      setError("No pudimos eliminar el archivo. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ng-internal-resource-collection mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <InternalPageHeader eyebrow="Recursos por unidad" title={title} description={description}
        meta={<Badge variant="outline">Unidad: {ramaConfig[activeRama].titulo}</Badge>} />
      {allowedRamas.length > 1 && <div className="ng-internal-filter-tabs flex flex-wrap gap-2" role="tablist" aria-label="Seleccionar unidad">
        {allowedRamas.map((rama) => <Button key={rama} role="tab" aria-pressed={rama === activeRama} variant={rama === activeRama ? "default" : "outline"} onClick={() => setActiveRama(rama)}>{ramaConfig[rama].titulo}</Button>)}
      </div>}

      {canPublish && <div className="ng-desk">
        <div>
          <label htmlFor={`resource-upload-${category}`} className="ng-desk__label">Publicar archivos para {ramaConfig[activeRama].titulo}</label>
          <p className="ng-desk__hint">PDF, documentos, imágenes o ZIP. Máximo 50 MB por archivo.</p>
        </div>
        <div className="ng-desk__input">
          <input ref={uploadInputRef} id={`resource-upload-${category}`} type="file" multiple disabled={busy} onChange={(event) => void handleUpload(event)}
            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.txt,.csv,.zip" className="sr-only" />
          <Button type="button" variant="outline" onClick={() => uploadInputRef.current?.click()} disabled={busy}>
            Elegir archivos
          </Button>
        </div>
        {busy && <p role="status" className="ng-desk__status"><Upload aria-hidden="true" />Guardando archivos…</p>}
      </div>}

      {error && <div role="alert" className="ng-surface__state ng-surface__state--error">
        <span>{error}</span><Button variant="outline" size="sm" onClick={() => void (failedDownload ? handleDownload(failedDownload) : refresh())}>{failedDownload ? "Reintentar descarga" : "Actualizar lista"}</Button>
      </div>}

      <div className="ng-surface">
        <header className="ng-surface__head">
          <div className="ng-surface__head-copy">
            <p className="ng-surface__eyebrow">Archivo compartido</p>
            <h2 className="ng-surface__title">{title} · {ramaConfig[activeRama].titulo}</h2>
            <p className="ng-surface__hint">Abre, descarga o administra los archivos disponibles para esta unidad.</p>
          </div>
        </header>
        {loading ? <p role="status" className="ng-surface__state"><Loader2 className="animate-spin" aria-hidden="true" />Cargando archivos…</p>
          : documents.length === 0 ? <p className="ng-surface__state">Todavía no hay archivos publicados para {ramaConfig[activeRama].titulo}.</p>
            : <ol className="ng-file">{documents.map((document, index) => <li key={document.id} className="ng-file__row">
              <span className="ng-file__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div className="ng-file__main">
                <span className="ng-file__icon"><FileText aria-hidden="true" /></span>
                <div className="ng-file__copy">
                  <p className="ng-file__name">{document.nombre}</p>
                  <p className="ng-file__meta">{formatFileSize(document.tamaño)} · {new Date(document.created_at).toLocaleDateString("es-UY")}</p>
                </div>
              </div>
              <div className="ng-file__actions">
                <Button variant="outline" size="sm" disabled={downloadingId !== null} onClick={() => void handleDownload(document)} aria-label={`Descargar ${document.nombre}`}>
                  {downloadingId === document.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
                  <span className="hidden sm:inline">{downloadingId === document.id ? "Preparando…" : "Descargar"}</span>
                </Button>
                {canPublish && <Button variant="ghost" size="icon" aria-label={`Eliminar ${document.nombre}`} disabled={busy} onClick={() => void handleDelete(document)}><Trash2 aria-hidden="true" /></Button>}
              </div>
            </li>)}</ol>}
      </div>
    </section>
  );
}
