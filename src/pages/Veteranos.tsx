import { Badge } from "@/components/ui/badge";
import { CalendarRange, Shield, Users2 } from "lucide-react";

type Veterano = {
  id: string;
  nombre: string;
  aniosActivo: string;
  rama: string;
};

const VETERANOS: Veterano[] = [
  {
    id: "1",
    nombre: "Carlos Alberto Lopez Garcia",
    aniosActivo: "1985-1992 (7 anos)",
    rama: "Scouts",
  },
  {
    id: "2",
    nombre: "Maria Ines Fernandez",
    aniosActivo: "1990-2005 (15 anos)",
    rama: "Guias",
  },
  {
    id: "3",
    nombre: "Luis Miguel Sanchez",
    aniosActivo: "2000-2018 (18 anos)",
    rama: "Rafa",
  },
];
// Estructura lista para completar registro desde wiki

const Veteranos = () => (
  <main className="ng-veterans-page">
    <header className="ng-veterans-hero">
      <div className="ng-veterans-hero__index"><span>MEMORIA</span><strong>VII</strong><Users2 aria-hidden="true" /></div>
      <div className="ng-veterans-hero__copy">
        <p className="ng-eyebrow">Comunidad histórica · Archivo vivo</p>
        <h1>Veteranos <em>del Grupo Séptimo</em></h1>
        <p>Reconocimiento a ex-integrantes que marcaron historia en distintas ramas y épocas del grupo.</p>
      </div>
    </header>

    <section className="ng-veterans-register" aria-label="Estado del registro">
      <div><Users2 aria-hidden="true" /><strong>{VETERANOS.length}</strong><span>Veteranos registrados</span></div>
      <div><CalendarRange aria-hidden="true" /><strong>0</strong><span>Períodos cargados</span></div>
      <div><Shield aria-hidden="true" /><strong>0</strong><span>Ramas documentadas</span></div>
    </section>

    <section className="ng-veterans-list" aria-labelledby="veterans-list-title">
      <div className="ng-veterans-list__heading">
        <p className="ng-eyebrow">Registro · {String(VETERANOS.length).padStart(2, "0")} fichas</p>
        <h2 id="veterans-list-title">Personas que dejaron huella</h2>
      </div>
      {VETERANOS.length === 0 ? (
        <div className="ng-veterans-empty">
          <Badge variant="outline">Historial en construcción</Badge>
          <p>Mostramos veteranos de ejemplo. Se completará con el historial completo de ex-integrantes desde la wiki.</p>
        </div>
      ) : (
        <ol className="ng-veterans-entries">
          {VETERANOS.map((veterano, index) => (
            <li key={veterano.id}>
              <span className="ng-veterans-entries__number">{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{veterano.nombre}</h3><p>{veterano.aniosActivo}</p></div>
              <Badge variant="outline">{veterano.rama}</Badge>
            </li>
          ))}
        </ol>
      )}
    </section>
  </main>
);

export default Veteranos;
