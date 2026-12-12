import { Reveal } from "@/components/Reveal";
import { Users } from "lucide-react";

const Compania = () => {
  return (
    <main className="ng-public-community ng-company-archive-page">
      <header className="ng-company-archive-cover">
        <p className="ng-kicker"><Users aria-hidden="true" /> Archivo <span>/</span> Compañía</p>
        <p className="ng-company-index-mark" aria-hidden="true">07—C</p>
        <h1>Sección <em>Compañía</em></h1>
        <p>En proceso de migración desde wiki.</p>
      </header>
    </main>
  );
};

export default Compania;



