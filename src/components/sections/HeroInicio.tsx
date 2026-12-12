import { ArrowDownRight, ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { OptimizedImage } from "@/components/OptimizedImage";
import { getOptimizedImageProps } from "@/lib/optimized-images";

export default function HeroInicio() {
  const heroImages = getOptimizedImageProps("hero");

  return (
    <section className="ng-hero" aria-labelledby="hero-title">
      <div className="ng-hero__media">
        <OptimizedImage
          {...heroImages}
          alt="La comunidad del Grupo Scout Séptimo reunida al aire libre."
          className="ng-hero__image"
          objectFit="cover"
          priority
          width={1200}
          height={800}
        />
      </div>
      <div className="ng-hero__scrim" aria-hidden="true" />

      <div className="ng-hero__content">
        <p className="ng-hero__place"><MapPin aria-hidden="true" /> Montevideo, Uruguay</p>
        <h1 id="hero-title">Crecer en comunidad.<br />Salir a descubrir.</h1>
        <p className="ng-hero__lead">
          Grupo Scout Séptimo, una comunidad de aventura y servicio en Montevideo.
        </p>
        <div className="ng-hero__actions">
          <Link className="ng-action ng-action--primary" to="/contacto#formulario">
            Coordinar una visita <ArrowRight aria-hidden="true" />
          </Link>
          <a className="ng-action ng-action--secondary" href="#unidades">
            Conocer las unidades <ArrowDownRight aria-hidden="true" />
          </a>
        </div>
        <p className="ng-hero__since">Desde 1964</p>
      </div>
      <a className="ng-hero__scroll" href="#quienes-somos" aria-label="Bajar para conocer el grupo">
        <span>Conocé el grupo</span><ArrowDownRight aria-hidden="true" />
      </a>
    </section>
  );
}
