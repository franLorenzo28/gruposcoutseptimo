import { Link } from "react-router-dom";
import { ArrowRight, Construction, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const DirigEn = () => (
  <main className="ng-staff-page">
    <section className="ng-staff-hero">
      <div className="ng-staff-hero__meta">
        <span>07</span>
        <span>Equipo de servicio</span>
        <UserCog aria-hidden="true" />
      </div>
      <div className="ng-staff-hero__copy">
        <p className="ng-eyebrow">Grupo Scout Séptimo · Montevideo</p>
        <h1>Educadores <em>del Grupo Séptimo</em></h1>
        <p>Sección en construcción. Próximamente podrás ver aquí nuestro equipo de educadores.</p>
      </div>
      <span className="ng-staff-hero__seal" aria-hidden="true">SÉPTIMO<br />SCOUT</span>
    </section>

    <section className="ng-staff-status" aria-labelledby="staff-status-title">
      <div className="ng-staff-status__symbol"><Construction aria-hidden="true" /></div>
      <div className="ng-staff-status__copy">
        <Badge variant="secondary">En proceso</Badge>
        <h2 id="staff-status-title">Estamos trabajando en esto</h2>
        <p>Pronto podrás conocer a nuestro equipo de educadores del Grupo Scout Séptimo.</p>
      </div>
      <Button asChild className="ng-staff-status__action">
        <Link to="/contacto">Contactanos <ArrowRight aria-hidden="true" /></Link>
      </Button>
    </section>
  </main>
);

export default DirigEn;
