import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Camera,
  FolderPlus,
  ImagePlus,
  Images,
  Trash2,
  FolderX,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { PageGridBackground } from "@/components/PageGridBackground";
import { getAuthUser } from "@/lib/backend";
import { isCurrentUserAdmin } from "@/lib/admin-permissions";
import {
  createAlbum,
  listAlbums,
  listImages,
  uploadImage,
  deleteImage,
  deleteAlbum,
} from "@/lib/gallery";
import { useToast } from "@/hooks/use-toast";
import EmailVerificationGuard from "@/components/EmailVerificationGuard";

type Album = {
  name: string;
  coverUrl?: string;
};

type ImageData = {
  url: string;
  path: string; // Para poder eliminar
};

const Galeria = () => {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [images, setImages] = useState<ImageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<string | null>(null);
  const [newAlbumName, setNewAlbumName] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        // Requiere sesión iniciada para acceder a la galería
        const auth = await getAuthUser();
        if (!auth) {
          navigate("/auth", { replace: true });
          return;
        }

        // Verificar admin usando el perfil del usuario actual
        const admin = await isCurrentUserAdmin();
        setIsAdmin(admin);

        // Cargar álbumes desde Storage
        console.log("Cargando álbumes...");
        const storageAlbums = await listAlbums().catch((err) => {
          console.error("Error cargando álbumes:", err);
          return [];
        });
        console.log("Álbumes encontrados:", storageAlbums);

        if (storageAlbums.length) {
          setAlbums(storageAlbums);
          setSelected(storageAlbums[0]!.name);
          const imgs = await listImages(storageAlbums[0]!.name).catch(() => []);
          setImages(imgs);
        } else {
          setAlbums([]);
          setImages([]);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  useEffect(() => {
    (async () => {
      if (!selected) return;
      setLoadingImages(true);
      const imgs = await listImages(selected).catch(() => []);
      setImages(imgs);
      setLoadingImages(false);
    })();
  }, [selected]);

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      toast({
        title: "Error",
        description: "El nombre del álbum no puede estar vacáo",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoadingImages(true);
      setShowCreateDialog(false);
      await createAlbum(newAlbumName.trim());
      const updated = await listAlbums().catch(() => []);
      setAlbums(updated);
      setSelected(newAlbumName.trim());
      const imgs = await listImages(newAlbumName.trim()).catch(() => []);
      setImages(imgs);
      setNewAlbumName("");
      toast({
        title: "Álbum creado",
        description: `El álbum "${newAlbumName.trim()}" se creó exitosamente.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `No se pudo crear el álbum: ${error}`,
        variant: "destructive",
      });
    } finally {
      setLoadingImages(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selected) {
      toast({
        title: "Error",
        description: "Primero selecciona un álbum",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoadingImages(true);

      for (const file of Array.from(files)) {
        await uploadImage(selected, file);
      }

      const imgs = await listImages(selected).catch(() => []);
      setImages(imgs);
      toast({
        title: "Fotos subidas",
        description: `${files.length} foto(s) subida(s) exitosamente.`,
      });
    } catch (error) {
      toast({
        title: "Error al subir fotos",
        description: `${error}`,
        variant: "destructive",
      });
    } finally {
      setLoadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (imagePath: string) => {
    setImageToDelete(imagePath);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!imageToDelete) return;

    try {
      setLoadingImages(true);
      await deleteImage(imageToDelete);
      const imgs = await listImages(selected).catch(() => []);
      setImages(imgs);
      toast({
        title: "✅ Imagen eliminada",
        description: "La imagen se eliminó correctamente de la galería.",
      });
    } catch (error) {
      toast({
        title: "❌ Error al eliminar",
        description: `No se pudo eliminar la imagen: ${error}`,
        variant: "destructive",
      });
    } finally {
      setLoadingImages(false);
      setShowDeleteDialog(false);
      setImageToDelete(null);
    }
  };

  const handleDeleteAlbum = async () => {
    if (!selected) return;
    if (
      !confirm(
        `¿Estás seguro de que quieres eliminar el álbum "${selected}" y todas sus fotos?`,
      )
    )
      return;

    try {
      setLoadingImages(true);
      await deleteAlbum(selected);
      const updated = await listAlbums().catch(() => []);
      setAlbums(updated);
      setSelected(updated.length > 0 ? updated[0]!.name : "");
      setImages([]);
      toast({
        title: "Álbum eliminado",
        description: `El álbum "${selected}" se eliminó correctamente.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `No se pudo eliminar el álbum: ${error}`,
        variant: "destructive",
      });
    } finally {
      setLoadingImages(false);
    }
  };

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const nextImage = () => {
    setLightboxIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, images.length]);

  return (
    <EmailVerificationGuard featureName="Galería">
    <PageGridBackground className="ng-public-community ng-gallery-page">
      {/* Hero */}
      <section className="ng-gallery-cover" aria-labelledby="gallery-title">
        <div className="ng-gallery-cover-inner">
          <p className="ng-kicker"><Camera aria-hidden="true" /> Galería</p>
          <h1 id="gallery-title">Momentos <em>del Grupo</em></h1>
          <p>Explora los álbumes y revive nuestras actividades</p>
        </div>
      </section>

      <div className="ng-gallery-library">
      {/* Admin bar */}
      {isAdmin && (
        <section className="ng-gallery-admin" aria-label="Administrar galería">
            <div>
              <p>Herramientas del archivo</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="gap-1 sm:gap-2 text-xs sm:text-sm"
              >
                <FolderPlus className="w-3 h-3 sm:w-4 sm:h-4" /> Crear álbum
              </Button>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                  id="upload-input"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    document.getElementById("upload-input")?.click()
                  }
                  className="gap-1 sm:gap-2 text-xs sm:text-sm"
                  disabled={!selected}
                >
                  <ImagePlus className="w-3 h-3 sm:w-4 sm:h-4" /> Subir fotos
                </Button>
              </div>
              {selected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDeleteAlbum}
                  className="gap-1 sm:gap-2 text-xs sm:text-sm text-destructive hover:text-destructive"
                >
                  <FolderX className="w-3 h-3 sm:w-4 sm:h-4" /> Eliminar
                </Button>
              )}
            </div>
        </section>
      )}

      {/* Album index */}
      <section className="ng-gallery-albums" aria-labelledby="gallery-albums-title">
          <header><p className="ng-kicker">Índice visual</p><h2 id="gallery-albums-title">Álbumes</h2></header>
          {!loading && albums.length === 0 ? (
            <div className="ng-gallery-no-albums">
              <p>
                {isAdmin
                  ? "No hay álbumes todavía. Crea tu primer álbum arriba."
                  : "No hay álbumes disponibles."}
              </p>
            </div>
          ) : (
            <div className="ng-gallery-album-list">
              {albums.map((a, index) => (
                <button
                  key={a.name}
                  type="button"
                  onClick={() => setSelected(a.name)}
                  disabled={loadingImages}
                  aria-pressed={selected === a.name}
                  className={`ng-gallery-album ${
                    selected === a.name
                      ? "is-active"
                      : ""
                  }`}
                >
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{a.name}
                </button>
              ))}
            </div>
          )}
      </section>

      {/* Photographic record */}
      <section className="ng-gallery-wall" aria-label={selected ? `Fotos del álbum ${selected}` : "Fotos de la galería"}>
          {loadingImages ? (
            <div className="ng-gallery-loading" role="status">
              <div className="ng-gallery-spinner" aria-hidden="true" />
              <p>Cargando fotografías...</p>
            </div>
          ) : images.length ? (
            <div className="ng-gallery-photo-grid">
              {images.map((img, idx) => (
                <Card
                  key={idx}
                  className="ng-gallery-photo"
                  role="button"
                  tabIndex={0}
                  aria-label={`Abrir imagen ${idx + 1}`}
                  onClick={() => openLightbox(idx)}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openLightbox(idx);
                    }
                  }}
                >
                  <div>
                    <OptimizedImage
                      src={img.url}
                      alt={`Foto de galería ${idx + 1}`}
                      aspectRatio="square"
                      loading="lazy"
                      showPlaceholder
                      className="ng-gallery-photo-image"
                    />
                    {isAdmin && (
                      <div className="ng-gallery-photo-controls">
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(img.path);
                          }}
                          aria-label={`Eliminar imagen ${idx + 1}`}
                        >
                          <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="ng-gallery-empty">
              <Images aria-hidden="true" />
              <p>
                No hay imágenes en este álbum todavía.
              </p>
            </div>
          )}
      </section>
      </div>

      {/* Dialog para crear álbum */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear nuevo álbum</DialogTitle>
            <DialogDescription>
              Ingresa el nombre del álbum o carpeta para organizar tus fotos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="album-name">Nombre del álbum</Label>
              <Input
                id="album-name"
                placeholder="Ej: Campamento 2025"
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleCreateAlbum();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateAlbum}>
              <FolderPlus className="w-4 h-4 mr-2" />
              Crear álbum
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog para confirmar eliminación */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar imagen?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La imagen se eliminará
              permanentemente de la galería.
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

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-7xl w-full h-[90vh] p-0 bg-black/95 border-none">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Imagen principal */}
            {images.length > 0 && lightboxIndex < images.length && images[lightboxIndex] && (
              <img
                src={images[lightboxIndex].url}
                alt={`Imagen ${lightboxIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                loading="lazy"
                decoding="async"
              />
            )}

            {/* Botón cerrar */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 text-white hover:bg-white/20"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-6 h-6" />
            </Button>

            {/* Botón anterior */}
            {images.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
                onClick={prevImage}
              >
                <ChevronLeft className="w-8 h-8" />
              </Button>
            )}

            {/* Botón siguiente */}
            {images.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
                onClick={nextImage}
              >
                <ChevronRight className="w-8 h-8" />
              </Button>
            )}

            {/* Contador */}
            {images.length > 0 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-full text-sm">
                {lightboxIndex + 1} / {images.length}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer global en App.tsx */}
    </PageGridBackground>
    </EmailVerificationGuard>
  );
};

export default Galeria;



