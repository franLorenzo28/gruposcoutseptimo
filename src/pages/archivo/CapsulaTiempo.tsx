import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Reveal } from "@/components/Reveal";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Image as ImageIcon,
  MapPin,
} from "lucide-react";

type HitoCorreo = {
  fecha: string;
  autor: string;
  detalle: string;
};

const hitosCorreo: HitoCorreo[] = [
  {
    fecha: "17-MAY-2014",
    autor: "Javier Lorenzo Gómes",
    detalle:
      "Se presenta la idea impulsada por Carlo: crear una cápsula de recuerdos, anécdotas y vivencias para abrirla a los 100 años del Grupo.",
  },
  {
    fecha: "21-MAY-2014",
    autor: "Ricardo Hein",
    detalle:
      "Se ordena el proyecto en cinco ejes: quiénes, cuándo, dónde, qué y cómo, para concretarlo dentro del marco de los 50 años.",
  },
  {
    fecha: "23-MAY-2014",
    autor: "Ricardo Hein",
    detalle:
      "El Colegio Alemán aprueba la iniciativa y habilita avanzar con la organización del acto y la instalación.",
  },
  {
    fecha: "29-MAY-2014",
    autor: "Marcel Barceló",
    detalle:
      "Se confirma ubicación en el patio principal del Colegio Alemán, en zona visible y accesible, con coordinación del arquitecto.",
  },
  {
    fecha: "24-JUN-2014",
    autor: "TriClan / Grupo Scout Séptimo",
    detalle:
      "Fecha definida para el acto por los 50 años y entierro de la cápsula con placa identificadora para abrirse en 2064.",
  },
];

const imagenesGaleria = [
  { src: "/archivo/capsula-tiempo/capsula.jpg", alt: "Cápsula del tiempo" },
  { src: "/archivo/capsula-tiempo/capsula_2.jpg", alt: "Cápsula del tiempo 2" },
  { src: "/archivo/capsula-tiempo/capsula_4.jpg", alt: "Cápsula del tiempo 4" },
  { src: "/archivo/capsula-tiempo/capsula_5.JPG", alt: "Cápsula del tiempo 5" },
  { src: "/archivo/capsula-tiempo/capsula_6.JPG", alt: "Cápsula del tiempo 6" },
  { src: "/archivo/capsula-tiempo/capsula_7.JPG", alt: "Cápsula del tiempo 7" },
  { src: "/archivo/capsula-tiempo/capsula_8.JPG", alt: "Cápsula del tiempo 8" },
  { src: "/archivo/capsula-tiempo/capsula_articulo.png", alt: "Artículo de la cápsula" },
  { src: "/archivo/capsula-tiempo/capsula_carlo_lorenzo.jpg", alt: "Registro Carlo Lorenzo" },
  { src: "/archivo/capsula-tiempo/capsula_ds.jpg", alt: "Cápsula DS" },
  { src: "/archivo/capsula-tiempo/capsula_ds_3.jpg", alt: "Cápsula DS 3" },
  { src: "/archivo/capsula-tiempo/capsula_placa.jpg", alt: "Placa de la cápsula" },
];

const CapsulaTiempo = () => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxOpen = lightboxIndex !== null;

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const prevImage = () => {
    if (lightboxIndex === null || imagenesGaleria.length === 0) return;
    setLightboxIndex(
      (lightboxIndex - 1 + imagenesGaleria.length) % imagenesGaleria.length,
    );
  };

  const nextImage = () => {
    if (lightboxIndex === null || imagenesGaleria.length === 0) return;
    setLightboxIndex((lightboxIndex + 1) % imagenesGaleria.length);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (event.key === "ArrowLeft") prevImage();
      if (event.key === "ArrowRight") nextImage();
      if (event.key === "Escape") closeLightbox();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, lightboxIndex]);

  return (
    <main className="ng-public-community ng-capsule-page">
      <header className="ng-capsule-cover">
        <p className="ng-kicker"><Clock3 aria-hidden="true" /> Archivo <span>/</span> Cápsula del Tiempo</p>
        <div className="ng-capsule-cover-title"><p>50 años · memoria para el futuro</p><h1>Cápsula del <em>Tiempo</em></h1></div>
        <p className="ng-capsule-cover-intro">
          Proyecto del 50 aniversario del Grupo Scout Séptimo: una cápsula
          enterrada en el Colegio Alemán para abrirse en 2064, al cumplir
          100 años.
        </p>
        <span className="ng-capsule-seal" aria-label="Apertura prevista en 2064">2064</span>
      </header>

      <section className="ng-capsule-brief" aria-label="Resumen del proyecto">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto grid gap-4 md:grid-cols-2">
            <Reveal>
              <Card className="ng-capsule-brief-item">
                <CardContent className="p-5 sm:p-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wide mb-3">
                    <CheckCircle2 className="h-4 w-4" />
                    Qué fue
                  </div>
                  <h2 className="text-xl font-semibold mb-2">
                    Una iniciativa del TriClan por los 50 años
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    A partir de la propuesta de Carlo Lorenzo, se definió crear
                    una cápsula con recuerdos, objetos, mensajes y testimonios
                    de antiguos scouts del 7mo (generación 1964-1984) como
                    legado para las generaciones futuras.
                  </p>
                </CardContent>
              </Card>
            </Reveal>

            <Reveal>
              <Card className="ng-capsule-brief-item">
                <CardContent className="p-5 sm:p-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wide mb-3">
                    <MapPin className="h-4 w-4" />
                    Dónde y cuándo
                  </div>
                  <h2 className="text-xl font-semibold mb-2">
                    Colegio Alemán, acto del 24/06/2014
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Se acordó su instalación en el patio principal del Colegio
                    Alemán (calle Soca), con una placa identificadora. La
                    apertura prevista es al cumplirse los 100 años del Grupo,
                    en 2064.
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="ng-capsule-definition">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4">
                Definición del proyecto (síntesis)
              </h2>
            </Reveal>
            <Reveal>
              <Card className="ng-capsule-definition-sheet">
                <CardContent className="p-5 sm:p-6">
                  <ol className="space-y-3 text-sm sm:text-base text-muted-foreground">
                    <li>
                      <strong className="text-foreground">1) Quiénes:</strong>{" "}
                      iniciativa y ejecución de los integrantes del TriClan,
                      antiguos scouts vinculados al 7mo entre 1964 y 1984.
                    </li>
                    <li>
                      <strong className="text-foreground">2) Cuándo:</strong>{" "}
                      acto del 24/06/2014, en el marco de los 50 años del Grupo.
                    </li>
                    <li>
                      <strong className="text-foreground">3) Dónde:</strong>{" "}
                      Colegio Alemán de la calle Soca.
                    </li>
                    <li>
                      <strong className="text-foreground">4) Qué:</strong>{" "}
                      un legado para 2064 con memoria scout y mensaje de
                      continuidad del Movimiento.
                    </li>
                    <li>
                      <strong className="text-foreground">5) Cómo:</strong>{" "}
                      mediante objetos tangibles: cartas, fotos impresas,
                      memorabilia, prendas y recuerdos debidamente referenciados.
                    </li>
                  </ol>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="ng-capsule-timeline">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold">Cronología de correos</h2>
            </Reveal>
            <ol className="ng-capsule-timeline-list">
              {hitosCorreo.map((hito, index) => (
                <li key={`${hito.fecha}-${hito.autor}`}>
                  <span className="ng-capsule-timeline-index" aria-hidden="true">0{index + 1}</span>
                  <article>
                    <p className="ng-capsule-timeline-meta"><time>{hito.fecha}</time><span>{hito.autor}</span></p>
                    <p>{hito.detalle}</p>
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="ng-capsule-film">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-6xl mx-auto">
            <video className="block w-full h-auto max-h-[58vh]" controls preload="metadata">
              <source src="/archivo/capsula-tiempo/video_capsula_tiempo.mp4" type="video/mp4" />
              Tu navegador no puede reproducir este video.
            </video>
          </Reveal>
        </div>
      </section>

      <section className="ng-capsule-gallery">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <Reveal>
              <div className="flex items-center gap-2 mb-5">
                <ImageIcon className="h-5 w-5 text-primary" />
                <h2 className="text-xl sm:text-2xl font-semibold">Material fotográfico del proyecto</h2>
              </div>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {imagenesGaleria.map((imagen, index) => (
                <Reveal key={imagen.src} delay={index * 0.04}>
                  <Card className="overflow-hidden border border-border/70 bg-card/90 shadow-sm">
                    <button
                      type="button"
                      onClick={() => openLightbox(index)}
                      className="ng-capsule-photo-button"
                    >
                      <img
                        src={imagen.src}
                        alt={imagen.alt}
                        className="h-64 w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Dialog open={lightboxOpen} onOpenChange={(open) => !open && closeLightbox()}>
        <DialogContent className="max-w-6xl p-0 overflow-hidden bg-background/95 border-border/70">
          {lightboxIndex !== null && imagenesGaleria[lightboxIndex] && (
            <div className="relative">
              <img
                src={imagenesGaleria[lightboxIndex].src}
                alt={imagenesGaleria[lightboxIndex].alt}
                className="w-full h-[72vh] object-contain bg-black"
              />

              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute left-3 top-1/2 -translate-y-1/2"
                onClick={prevImage}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute right-3 top-1/2 -translate-y-1/2"
                onClick={nextImage}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/80 px-3 py-1 text-xs text-foreground">
                {lightboxIndex + 1} / {imagenesGaleria.length}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </main>
  );
};

export default CapsulaTiempo;
