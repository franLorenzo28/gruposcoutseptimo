import { Link } from "react-router-dom";
import { ArrowRight, Compass, Flame, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";
import { OptimizedImage } from "@/components/OptimizedImage";

type RamaLandingProps = {
  title: string;
  lema: string;
  ageRange: string;
  intro: string;
  paragraphs: string[];
  bullets: string[];
  image: string | { src: string; webpSrc: string };
  imageAlt: string;
  accentClass: string;
};

export default function RamaLanding({
  title,
  lema,
  ageRange,
  intro,
  paragraphs,
  bullets,
  image,
  imageAlt,
}: RamaLandingProps) {
  return (
    <main className="ng-public-community ng-branch-page">
      <section className="ng-branch-opening" aria-labelledby="branch-title">
        <div className="ng-branch-copy">
          <p className="ng-kicker"><Compass aria-hidden="true" /> Unidad Scout</p>
          <p className="ng-branch-index" aria-hidden="true">07 <span>/ UNIDAD</span></p>
          <h1 id="branch-title">{title}</h1>
          <p className="ng-branch-age"><span>{ageRange}</span><span aria-hidden="true">·</span><span>{lema}</span></p>
          <p className="ng-branch-intro">{intro}</p>
          <div className="ng-branch-actions">
            <Button asChild>
              <Link to={`/contacto?unidad=${encodeURIComponent(title)}`}>
                Quiero sumarme <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/interno">Acceso de miembros</Link>
            </Button>
          </div>
          <div className="ng-branch-facts" aria-label="Enfoques de la unidad">
            <p><span>Franja de edad</span><strong>{ageRange}</strong></p>
            <p><span>Método</span><strong>Aprender haciendo</strong></p>
            <p><span>Enfoque</span><strong>Comunidad y servicio</strong></p>
          </div>
        </div>

        <figure className="ng-branch-photo">
          {typeof image === "string" ? (
            <img src={image} alt={imageAlt} loading="lazy" decoding="async" />
          ) : (
            <OptimizedImage
              src={image.src}
              webpSrc={image.webpSrc}
              alt={imageAlt}
              objectFit="cover"
              loading="lazy"
            />
          )}
          <figcaption><span>Vida de grupo</span><span>{title} · Grupo Scout Séptimo</span></figcaption>
        </figure>
      </section>

      <section className="ng-branch-story" aria-label={`Sobre ${title}`}>
        <div className="ng-branch-story-heading">
          <p className="ng-kicker">La experiencia</p>
          <h2>Una etapa para crecer en comunidad.</h2>
        </div>
        <div className="ng-branch-story-body">
          {paragraphs.map((paragraph, index) => (
            <p key={paragraph} className={index === 0 ? "ng-branch-lead" : undefined}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section className="ng-branch-practice" aria-labelledby="branch-practice-title">
        <div className="ng-branch-practice-heading">
          <p className="ng-kicker">En la práctica</p>
          <h2 id="branch-practice-title">Actividades durante todo el año</h2>
          <p>Una propuesta educativa que se vive en equipo, con desafíos adecuados a cada etapa.</p>
        </div>
        <ol className="ng-branch-practice-list">
          {bullets.map((item, index) => (
            <li key={item}>
              <span className="ng-branch-practice-number">0{index + 1}</span>
              <ShieldCheck aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </section>

      <aside className="ng-branch-invitation">
        <Flame aria-hidden="true" />
        <p>¿Te gustaría conocer la unidad?</p>
        <Button asChild>
          <Link to={`/contacto?unidad=${encodeURIComponent(title)}`}>
            Conversar con el grupo <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </aside>
    </main>
  );
}
