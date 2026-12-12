import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Flame, Calendar, Download, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  listLagerfeuerFiles,
  uploadLagerfeuerFile,
  deleteLagerfeuerFile,
  type LagerfeuerFile,
} from "@/lib/lagerfeuer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const AmLagerfeuer = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [lagerfeuers, setLagerfeuers] = useState<LagerfeuerFile[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    checkAdmin();
    loadFiles();
  }, []);

  const checkAdmin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    if (!user) {
      setIsAdmin(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("rol_adulto")
      .eq("user_id", user?.id)
      .single();

    setIsAdmin(profile?.rol_adulto === "admin");
  };

  const loadFiles = async () => {
    try {
      setLoading(true);
      const files = await listLagerfeuerFiles();
      setLagerfeuers(files);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "No se pudieron cargar los archivos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      for (const file of Array.from(files)) {
        // Validar que sea PDF
        if (file.type !== "application/pdf") {
          toast({
            title: "Error",
            description: `${file.name} no es un archivo PDF`,
            variant: "destructive",
          });
          continue;
        }

        await uploadLagerfeuerFile(file);
      }

      toast({
        title: "Archivos subidos",
        description: `Se subieron ${files.length} archivo(s) exitosamente`,
      });

      await loadFiles();
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "No se pudieron subir los archivos",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (path: string) => {
    setDeleteTarget(path);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteLagerfeuerFile(deleteTarget);
      toast({
        title: "Archivo eliminado",
        description: "El archivo se eliminó exitosamente",
      });
      await loadFiles();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "No se pudo eliminar el archivo",
        variant: "destructive",
      });
    } finally {
      setDeleteTarget(null);
      setShowDeleteDialog(false);
    }
  };

  return (
    <main className="ng-public-community ng-lagerfeuer-page">
      <header className="ng-lagerfeuer-cover">
        <p className="ng-kicker"><Flame aria-hidden="true" /> Tradición Scout <span>/</span> Archivo</p>
        <div><p className="ng-lagerfeuer-edition">REGISTRO DE ENCUENTROS</p><h1>Am <em>Lagerfeuer</em></h1></div>
        <p className="ng-lagerfeuer-intro">
          Repositorio de nuestras reuniones nocturnas alrededor del fuego.
          Aquá encontrarás los registros de cada Am Lagerfeuer: cantos,
          historias y momentos compartidos que forman parte de nuestra
          historia scout.
        </p>
      </header>

      {/* Lista de Am Lagerfeuers */}
      <section className="ng-lagerfeuer-archive" aria-label="Registros de Am Lagerfeuer">
          <div className="ng-lagerfeuer-archive-heading"><p className="ng-kicker">Biblioteca de encuentros</p><h2>Ediciones disponibles</h2></div>
            {/* Admin Upload Section */}
            {isAdmin && (
              <Card className="ng-lagerfeuer-upload">
                <CardContent>
                  <div>
                    <div>
                      <h3 className="font-semibold mb-1">
                        Subir Am Lagerfeuer (Admin)
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Solo archivos PDF. Nombra el archivo como: YYYY-NN-descripcion.pdf
                      </p>
                    </div>
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="application/pdf"
                        onChange={handleUpload}
                        className="hidden"
                      />
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        {uploading ? "Subiendo..." : "Subir PDFs"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {loading ? (
              <div className="ng-lagerfeuer-state" role="status">
                <p className="text-muted-foreground">Cargando archivos...</p>
              </div>
            ) : lagerfeuers.length === 0 ? (
              <div className="ng-lagerfeuer-state">
                <Flame aria-hidden="true" />
                <p className="text-muted-foreground">
                  No hay Am Lagerfeuers disponibles aún
                </p>
              </div>
            ) : (
              <ol className="ng-lagerfeuer-list">
                {lagerfeuers.map((event, index) => (
                  <li
                    key={index}
                  >
                    <article className="ng-lagerfeuer-record">
                      <span className="ng-lagerfeuer-number">{String(index + 1).padStart(2, "0")}</span>
                      <div className="ng-lagerfeuer-record-copy">
                        <p className="ng-lagerfeuer-date"><Calendar aria-hidden="true" />{event.fileName}</p>
                        <h3>
                                Am Lagerfeuer {event.año}
                        </h3>
                        <p className="ng-lagerfeuer-theme">
                                {event.tema}
                        </p>
                              {event.editores && (
                                <p className="ng-lagerfeuer-editors">
                                  Editores: {event.editores}
                                </p>
                              )}
                      </div>
                      <div className="ng-lagerfeuer-actions">
                          <a
                            href={event.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                          >
                            <Button
                              className="gap-2"
                              variant="default"
                            >
                              <Download className="w-4 h-4" />
                              Descargar
                            </Button>
                          </a>
                          {isAdmin && (
                            <Button
                              variant="destructive"
                              size="icon"
                              onClick={() => handleDelete(event.path)}
                              aria-label={`Eliminar Am Lagerfeuer ${event.año}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            )}

            {/* Mensaje informativo */}
            <Card className="ng-lagerfeuer-invitation">
              <CardContent>
                <Flame aria-hidden="true" />
                <h3 className="text-lg sm:text-xl font-bold mb-3">
                  ¿Tenés registros de Am Lagerfeuers anteriores?
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground mb-4">
                  Si tenés fotos, videos o documentos de Am Lagerfeuers
                  históricos del grupo, ayúdanos a completar este repositorio.
                  Contactá con los educadores para compartir tus archivos.
                </p>
              </CardContent>
            </Card>
      </section>

      {/* AlertDialog para confirmar eliminación */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar archivo?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El archivo se eliminará
              permanentemente del repositorio.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Footer global en App.tsx */}
    </main>
  );
};

export default AmLagerfeuer;




