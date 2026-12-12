import { useNavigate } from "react-router-dom";
import Dashboard from "./admin/Dashboard";
import { useAdminAccess } from "@/context/AdminAccessContext";
import { adminTabRouteMap, type AdminDashboardTab } from "@/app/routes/admin-tabs";

type AdminPanelProps = {
  initialTab?: AdminDashboardTab;
};

export default function AdminPanel({ initialTab = "overview" }: AdminPanelProps) {
  const access = useAdminAccess();
  const navigate = useNavigate();

  return (
    <div className="ng-admin-console page-animate min-h-screen bg-transparent">
      <Dashboard
        currentAccess={access}
        initialTab={initialTab}
        onTabChange={(tab) => navigate(adminTabRouteMap[tab])}
      />
    </div>
  );
}
