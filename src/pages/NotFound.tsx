import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="ng-not-found">
      <div className="ng-not-found__route" aria-hidden="true"><span>RUTA</span><strong>404</strong><i /><i /><i /><Compass /></div>
      <div className="ng-not-found__copy">
          <p className="ng-eyebrow"><Compass className="h-4 w-4" /> Ruta no encontrada</p>
          <h1 className="mt-4 text-5xl sm:text-7xl">Este camino termina acá.</h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            La pagina que buscaste no existe o fue movida. Te ayudamos a retomar el camino.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/">Volver al inicio</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/contacto">Contactar al grupo</Link>
            </Button>
          </div>
      </div>
    </div>
  );
};

export default NotFound;
