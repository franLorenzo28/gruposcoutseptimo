import { Outlet } from "react-router-dom";
import ScrollAlInicio from "@/components/layout/ScrollAlInicio";
import TransicionRuta from "@/components/layout/TransicionRuta";
import SaltarAlContenido from "@/components/layout/SaltarAlContenido";
import { AdminPlatformNav } from "@/app/components/AdminPlatformNav";

export function AdminPlatformLayout() {
  return (
    <div className="ng-admin-root min-h-screen bg-background">
      <ScrollAlInicio />
      <SaltarAlContenido />
      <AdminPlatformNav />
      <main id="main-content" tabIndex={-1} className="ng-admin-body min-h-screen">
        <TransicionRuta>
          <Outlet />
        </TransicionRuta>
      </main>
    </div>
  );
}
