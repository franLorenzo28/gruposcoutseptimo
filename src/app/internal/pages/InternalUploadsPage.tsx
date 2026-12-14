import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileText, Loader2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InternalPageHeader } from "@/app/internal/components/InternalPageHeader";
import { ModulePending } from "@/app/internal/components/ModulePending";
import { ramaConfig } from "@/app/internal/rama-storage";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { isLocalBackend } from "@/lib/backend";
import { formatFileSize } from "@/lib/documentos";
import { startFileDownload } from "@/lib/file-download";
import { deletePppFile, getPppDownloadUrl, listPppFiles, listPppOwnerNames, uploadPppFile, type PppFile, type PppRama } from "@/lib/ppp-files";

function eligibleRama(value: string): value is PppRama {
  return value === "pioneros" || value === "rover";
}

export default function InternalUploadsPage() {
  const { session } = useMemberAuth();
  const availableRamas = (session?.allowedRamas?.length ? session.allowedRamas : session ? [session.rama] : []).filter(eligibleRama);
  const [activeRama, setActiveRama] = useState<PppRama>(availableRamas[0] ?? "pioneros");
  const [files, setFiles] = useState<PppFile[]>([]);
  const [ownerNames, setOwnerNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [failedDownload, setFailedDownload] = useState<PppFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const localBackend = isLocalBackend();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => {
    if (localBackend || availableRamas.length === 0) return;
    setLoading(true);
    setError(null);
    setFailedDownload(null);
    try {
      const data = await listPppFiles(activeRama);
      setFiles(data);
      const ids = Array.from(new Set(data.map((file) => file.owner_id)));
      try { setOwnerNames(await listPppOwnerNames(ids)); }
      catch { setOwnerNames({}); }
    } catch {
      setError("No pudimos cargar los archivos de progresión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }, [activeRama, availableRamas.length, localBackend]);

  useEffect(() => { void refresh(); }, [refresh]);

  if (!session) return null;
  if (localBackend) return <ModulePending title="Progresión personal" description="Los archivos de progresión estarán disponibles en la plataforma conectada a Supabase." />;

  if (!availableRamas.length) return <section className="mx-auto max-w-4xl px-4 py-6">
    <InternalPageHeader eyebrow="Progresión personal" title="Plan de Progresión Personal" description="Este espacio corresponde a Pioneros, Rovers y sus educadores autorizados." />
  </section>;

  const canUpload = session.accessType !== "educador" && session.rama === activeRama;
  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    setBusy(true);
    setError(null);
    setFailedDownload(null);
    try {
      for (const file of selected) await uploadPppFile(activeRama, file);
      await refresh();
    } catch (cause) {
      await refresh();
      setError(cause instanceof Error && cause.message.startsWith("Sube un PDF") ? cause.message : "No pudimos guardar todos los archivos. Revisa la lista antes de reintentar.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (file: PppFile) => {
    setError(null);
    setDownloadingId(file.id);
    try { startFileDownload(await getPppDownloadUrl(file)); setFailedDownload(null); }
    catch { setError("No pudimos descargar el archivo. Intenta de nuevo."); setFailedDownload(file); }
    finally { setDownloadingId(null); }
  };

  const handleDelete = async (file: PppFile) => {
    if (!window.confirm(`¿Eliminar ${file.original_filename}?`)) return;
    setBusy(true);
    setError(null);
    setFailedDownload(null);
    try { await deletePppFile(file); await refresh(); }
    catch { setError("No pudimos eliminar el archivo. Intenta de nuevo."); }
    finally { setBusy(false); }
  };

  return <section className="ng-internal-uploads mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
    <InternalPageHeader eyebrow="Progresión personal" title="Plan de Progresión Personal"
      description={session.accessType === "educador" ? "Consulta los archivos compartidos por integrantes de tu unidad." : "Guarda aquí tus archivos de progresión para consultarlos con tu equipo educativo."}
      meta={<Badge variant="outline">Unidad: {ramaConfig[activeRama].titulo}</Badge>} />
    {availableRamas.length > 1 && <div className="ng-internal-filter-tabs flex flex-wrap gap-2" role="tablist" aria-label="Seleccionar unidad">
      {availableRamas.map((rama) => <Button key={rama} role="tab" aria-pressed={rama === activeRama} variant={rama === activeRama ? "default" : "outline"} onClick={() => setActiveRama(rama)}>{ramaConfig[rama].titulo}</Button>)}
    </div>}

    {canUpload && <div className="ng-desk">
      <div>
        <label htmlFor="ppp-upload" className="ng-desk__label">Subir archivos a mi progresión</label>
        <p className="ng-desk__hint">PDF o imágenes JPG, PNG y WebP. Máximo 20 MB por archivo. Solo tú y los educadores autorizados de tu unidad pueden verlos.</p>
      </div>
      <div className="ng-desk__input">
        <input ref={uploadInputRef} id="ppp-upload" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={busy}
          onChange={(event) => void handleUpload(event)} className="sr-only" />
        <Button type="button" variant="outline" onClick={() => uploadInputRef.current?.click()} disabled={busy}>
          Elegir archivos
        </Button>
      </div>
    </div>}

    {busy && <p role="status" className="ng-desk__status"><Loader2 className="animate-spin" aria-hidden="true" />Guardando cambios…</p>}
    {error && <div role="alert" className="ng-surface__state ng-surface__state--error">
      <span>{error}</span><Button size="sm" variant="outline" onClick={() => void (failedDownload ? handleDownload(failedDownload) : refresh())}>{failedDownload ? "Reintentar descarga" : "Actualizar lista"}</Button>
    </div>}

    <div className="ng-surface">
      <header className="ng-surface__head">
        <div className="ng-surface__head-copy">
          <p className="ng-surface__eyebrow">Archivos de progresión</p>
          <h2 className="ng-surface__title">{ramaConfig[activeRama].titulo}</h2>
          <p className="ng-surface__hint">{session.accessType === "educador" ? "Revisa los archivos compartidos por integrantes de tu unidad." : "Tus archivos guardados, listos para consultar con tu equipo educativo."}</p>
        </div>
      </header>
      {loading ? <p role="status" className="ng-surface__state"><Loader2 className="animate-spin" aria-hidden="true" />Cargando archivos…</p>
        : files.length === 0 ? <p className="ng-surface__state">Todavía no hay archivos de progresión para esta unidad.</p>
        : <ol className="ng-file">{files.map((file, index) => <li key={file.id} className="ng-file__row">
          <span className="ng-file__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div className="ng-file__main">
            <span className="ng-file__icon"><FileText aria-hidden="true" /></span>
            <div className="ng-file__copy">
              <p className="ng-file__name">{file.original_filename}</p>
              <p className="ng-file__meta">{ownerNames[file.owner_id] || "Integrante"} · {formatFileSize(file.size_bytes)} · {new Date(file.created_at).toLocaleDateString("es-UY")}</p>
            </div>
          </div>
          <div className="ng-file__actions">
            <Button variant="outline" size="sm" disabled={downloadingId !== null} onClick={() => void handleDownload(file)} aria-label={`Descargar ${file.original_filename}`}>
              {downloadingId === file.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
              <span className="hidden sm:inline">{downloadingId === file.id ? "Preparando…" : "Descargar"}</span>
            </Button>
            {file.owner_id === session.authUserId && canUpload && <Button variant="ghost" size="icon" disabled={busy} aria-label={`Eliminar ${file.original_filename}`} onClick={() => void handleDelete(file)}><Trash2 aria-hidden="true" /></Button>}
          </div>
        </li>)}</ol>}
    </div>
  </section>;
}
