import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";
import { InternalPageHeader } from "./InternalPageHeader";

export function ModulePending({ title, description }: { title: string; description: string }) {
  return <section className="ng-internal-module-pending mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
    <InternalPageHeader eyebrow="En preparación" title={title} description={description} />
    <div className="ng-module-pending-note">
      <span className="ng-module-pending-icon"><Compass aria-hidden="true" /></span>
      <div><p>Ruta en preparación</p><h2>Este espacio todavía no está disponible</h2><p>Mientras lo preparamos, puedes consultar los documentos del grupo o los anuncios de tu unidad. Para saber cómo participar en una actividad, contacta a tu equipo educativo.</p></div>
      <nav aria-label="Otras secciones de la plataforma"><Button asChild><Link to="/interno/documentos">Ver documentos</Link></Button><Button asChild variant="outline"><Link to="/interno/anuncios">Ver anuncios</Link></Button></nav>
    </div>
  </section>;
}

