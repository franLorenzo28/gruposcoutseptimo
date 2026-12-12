import { Link, Navigate } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSupabaseUser } from "@/providers/AppProviders";
import { useMemberAuth } from "@/context/MemberAuthContext";

export default function InternalLoginEntry() {
  const { user, isUserLoading } = useSupabaseUser();
  const { isAuthenticated, isCheckingAuth } = useMemberAuth();
  if (isUserLoading || isCheckingAuth) return <div className="ng-login-gate grid min-h-screen place-items-center">Validando acceso...</div>;
  if (!user) return <Navigate to="/?auth=login&next=%2Finterno%2Fdashboard" replace />;
  if (isAuthenticated) return <Navigate to="/interno/dashboard" replace />;
  return <div className="ng-login-gate grid min-h-screen place-items-center px-4 py-12">
    <div className="ng-login-gate__sheet max-w-xl">
      <span className="ng-login-gate__index">ACCESO · REVISIÓN NECESARIA</span>
      <ShieldX className="mt-8 h-10 w-10 text-primary" aria-hidden="true" />
      <h1 className="mt-4 font-display text-4xl">Acceso interno no habilitado</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Tu cuenta pública está disponible. Para ingresar a la plataforma interna, el administrador debe agregarte y asignarte una unidad o rol.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><Button asChild><Link to="/mi-perfil">Mi perfil</Link></Button><Button asChild variant="outline"><Link to="/">Ir al inicio</Link></Button></div>
    </div>
  </div>;
}
