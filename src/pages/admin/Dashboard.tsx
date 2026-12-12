import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { apiFetch, isLocalBackend } from "@/lib/backend";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  Edit2,
  Trash2,
  Search,
  Users,
  Shield,
  Clock,
  CalendarDays,
  MessagesSquare,
  FileText,
  Layers,
  UserCheck,
  UserX,
  Eye,
  ArrowLeft,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { AdminAccess } from "@/lib/admin-permissions";
import { updateUserRole, normalizeRole } from "@/lib/admin-permissions";
import { isSupportedInternalUnit, needsInternalUnitReview } from "@/lib/internal-unit-review";
import type { AdminDashboardTab } from "@/app/routes/admin-tabs";

type EducatorUnit = "manada" | "tropa" | "pioneros" | "rovers";

const EDUCATOR_UNIT_OPTIONS: Array<{ value: EducatorUnit; label: string }> = [
  { value: "manada", label: "Manada (Lobatos)" },
  { value: "tropa", label: "Tropa (11-14 años)" },
  { value: "pioneros", label: "Pioneros" },
  { value: "rovers", label: "Rovers" },
];

function normalizeRoleText(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parseEducatorUnits(raw: string | null | undefined): EducatorUnit[] {
  const values = String(raw || "")
    .split(/[;,|]/g)
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .map((token) => {
      if (token === "manada" || token === "lobatos") return "manada" as const;
      if (token === "tropa") return "tropa" as const;
      if (token === "pioneros") return "pioneros" as const;
      if (token === "rovers" || token === "rover") return "rovers" as const;
      return null;
    })
    .filter((token): token is EducatorUnit => !!token);

  return Array.from(new Set(values));
}

type DashboardProps = {
  currentAccess: AdminAccess;
  initialTab?: AdminDashboardTab;
  onTabChange?: (tab: AdminDashboardTab) => void;
};

type LocalDashboardPayload = {
  users?: any[];
  groups?: any[];
  events?: any[];
  messages?: any[];
  groupMessages?: any[];
  pages?: any[];
  follows?: any[];
  notifications?: any[];

};

type RegistrationRequest = {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  tipo_relacion: string;
  rama: string | null;
  nombre_scout_relacionado: string | null;
  provider: string;
  status: string;
  requested_at: string;
  metadata: any;
};

export default function Dashboard({
  currentAccess,
  initialTab = "overview",
  onTabChange,
}: DashboardProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [internalUnits, setInternalUnits] = useState<Record<string, string>>({});
  const [showUnitReviewOnly, setShowUnitReviewOnly] = useState(false);
  const [updatingInternalAccessId, setUpdatingInternalAccessId] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, admins: 0, registradosHoy: 0 });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState<any | null>(null);
  const [editData, setEditData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [usernameMessage, setUsernameMessage] = useState("");
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [groups, setGroups] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [groupMessages, setGroupMessages] = useState<any[]>([]);
  const [pages, setPages] = useState<any[]>([]);
  const [follows, setFollows] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [pendingEducators, setPendingEducators] = useState<any[]>([]);
  const [pendingAccounts, setPendingAccounts] = useState<any[]>([]);
  const [testUserNombre, setTestUserNombre] = useState("");
  const [testUserApellido, setTestUserApellido] = useState("");
  const [testUserEmail, setTestUserEmail] = useState("");
  const [testUserPassword, setTestUserPassword] = useState("Test12345!");
  const [testUserStatus, setTestUserStatus] = useState<"activo" | "pendiente_email" | "pendiente_aprobacion" | "rechazado">("activo");
  const [editGroup, setEditGroup] = useState<any | null>(null);
  const [editEvent, setEditEvent] = useState<any | null>(null);
  const [editPage, setEditPage] = useState<any | null>(null);
  const [adminChatMessages, setAdminChatMessages] = useState<any[]>([]);
  const [adminChatConvId, setAdminChatConvId] = useState<string | null>(null);
  const [adminChatParticipants, setAdminChatParticipants] = useState<{userId: string; name: string}[]>([]);
  const [loadingAdminChat, setLoadingAdminChat] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(initialTab);
  const { toast } = useToast();
  const canManageRoles = currentAccess.canManageRoles;
  const canManageEducators = currentAccess.canManageEducators;
  const canDeleteUsers = currentAccess.canDeleteUsers;
  const canEditIdentity = currentAccess.isSuperAdmin;

  function getUserSortOrder(u: any): number {
    if (u.role === "admin") return 0;
    if (u.role === "mod") return 1;
    const normalized = normalizeRoleText(u.rol_adulto);
    if (
      normalized === "educador/a" ||
      normalized === "educador" ||
      normalized === "educadora"
    )
      return 2;
    return 3;
  }

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const orderA = getUserSortOrder(a);
      const orderB = getUserSortOrder(b);
      if (orderA !== orderB) return orderA - orderB;
      return (a.nombre_completo || "").localeCompare(b.nombre_completo || "");
    });
  }, [users]);

  function computeStats(list: any[]) {
    const admins = list?.filter((u: any) => u.role === "admin").length || 0;
    const registradosHoy = list?.filter((u: any) => u.created_at?.startsWith(new Date().toISOString().slice(0, 10))).length || 0;
    setStats({ total: list?.length || 0, admins, registradosHoy });
  }

  async function fetchData() {
    if (isLocalBackend()) {
      return;
    }

    setLoading(true);
    try {
      const usuarios = await apiFetch<any[]>("/v1/admin/users");
      setUsers(usuarios || []);
      computeStats(usuarios || []);
    } catch (error) {
      console.warn("Error loading profiles for admin:", error);
      setUsers([]);
      computeStats([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchLocalDashboardData() {
    setLoading(true);
    setLoadingAdmin(true);

    try {
      const payload = (await apiFetch("/v1/admin/dashboard-data")) as LocalDashboardPayload;
      const localUsers = payload.users || [];

      setUsers(localUsers);
      computeStats(localUsers);
      setGroups(payload.groups || []);
      setEvents(payload.events || []);
      setMessages(payload.messages || []);
      setGroupMessages(payload.groupMessages || []);
      setPages(payload.pages || []);
      setFollows(payload.follows || []);
      setNotifications(payload.notifications || []);

    } catch (error: any) {
      toast({
        title: "Error al cargar datos admin",
        description: error?.message || "No se pudieron cargar los datos del panel admin en backend local.",
        variant: "destructive",
      });
      setUsers([]);
      computeStats([]);
      setGroups([]);
      setEvents([]);
      setMessages([]);
      setGroupMessages([]);
      setPages([]);
      setFollows([]);
      setNotifications([]);
    } finally {
      setLoading(false);
      setLoadingAdmin(false);
    }
  }

  async function fetchAdminData() {
    if (isLocalBackend()) {
      return;
    }

    setLoadingAdmin(true);
    
    // Fetch registration_requests first (NEW TABLE)
    const registrationRequestsRes = await supabase
      .from("registration_requests")
      .select("*")
      .eq("status", "pending")
      .order("requested_at", { ascending: false })
      .limit(100);
    
    if (registrationRequestsRes.error) {
      console.error("Error fetching registration_requests:", registrationRequestsRes.error);
    } else {
      console.log("Fetched registration requests:", registrationRequestsRes.data?.length || 0);
    }

    // Cuentas con perfil pendiente de aprobación (flujo Supabase directo)
    const pendingAccountsRes = await supabase
      .from("profiles")
      .select("user_id, email, nombre_completo, username, account_status, created_at")
      .eq("account_status", "pendiente_aprobacion")
      .order("created_at", { ascending: true })
      .limit(100);
    if (pendingAccountsRes.error) {
      console.error("Error fetching pending accounts:", pendingAccountsRes.error);
      setPendingAccounts([]);
    } else {
      setPendingAccounts(pendingAccountsRes.data || []);
    }
    
    const [groupsRes, eventsRes, messagesRes, groupMessagesRes, pagesRes, followsRes, notificationsRes] = await Promise.all([
      supabase.from("groups").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("eventos").select("*").order("fecha_inicio", { ascending: false }).limit(200),
      supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("group_messages").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("site_pages").select("*").order("updated_at", { ascending: false }),
      supabase.from("follows").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(500),
    ]);

    const criticalError = groupsRes.error || eventsRes.error;
    
    if (criticalError) {
      toast({
        title: "Error al cargar datos admin",
        description: criticalError.message,
        variant: "destructive",
      });
    }

    setGroups(groupsRes.data || []);
    setEvents(eventsRes.data || []);
    setMessages(messagesRes.data || []);
    setGroupMessages(groupMessagesRes.data || []);
    setPages(pagesRes.data || []);
    setFollows(followsRes.data || []);
    setNotifications(notificationsRes.data || []);
    
    // Store registration requests for the new registration flow
    setRegistrationRequests((registrationRequestsRes.data || []) as unknown as RegistrationRequest[]);
    
    setLoadingAdmin(false);
  }

  async function handleApproveRegistration(requestId: string, action: "approve" | "reject", notes?: string) {
    if (!currentAccess.canOpenAdminPanel) return;
    
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !anonKey) {
        throw new Error("Supabase credentials not configured");
      }
      
      const response = await fetch(`${supabaseUrl}/functions/v1/approve-registration`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${anonKey}`,
          "apikey": anonKey,
        },
        body: JSON.stringify({ request_id: requestId, action, admin_notes: notes }),
      });
      
      const result = await response.json();
      
      if (!response.ok || result.error) {
        const errorMsg = result.error || result.message || `Edge Function error: ${response.status}`;
        console.error("Edge Function response:", result);
        throw new Error(errorMsg);
      }
      
      toast({
        title: action === "approve" ? "Usuario aprobado" : "Solicitud rechazada",
        description: action === "approve" 
          ? "El usuario fue creado y recibirá un email de confirmación." 
          : "La solicitud fue rechazada.",
      });
      
      await fetchAdminData();
    } catch (error: any) {
      console.error("handleApproveRegistration error:", error);
      toast({
        title: "Error",
        description: error?.message || "No se pudo procesar la solicitud.",
        variant: "destructive",
      });
    }
  }

  async function handleCreateTestUser() {
    if (!isLocalBackend()) return;
    if (!testUserNombre.trim() || !testUserApellido.trim() || !testUserEmail.trim()) {
      toast({
        title: "Completa el formulario",
        description: "Nombre, apellido y email son obligatorios.",
        variant: "destructive",
      });
      return;
    }

    try {
      await apiFetch("/admin/users/test-users", {
        method: "POST",
        body: JSON.stringify({
          nombre: testUserNombre.trim(),
          apellido: testUserApellido.trim(),
          email: testUserEmail.trim().toLowerCase(),
          password: testUserPassword.trim() || "Test12345!",
          status: testUserStatus,
        }),
      });
      toast({
        title: "Usuario de test creado",
        description: "La cuenta quedó disponible en el panel.",
      });
      setTestUserNombre("");
      setTestUserApellido("");
      setTestUserEmail("");
      setTestUserPassword("Test12345!");
      setTestUserStatus("activo");
      await fetchLocalDashboardData();
    } catch (error: any) {
      toast({
        title: "No se pudo crear",
        description: error?.message || "Error al crear el usuario de test.",
        variant: "destructive",
      });
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const extraStats = useMemo(() => {
    const usersWithUsername = users.filter((u) => !!u.username).length;
    const publicProfiles = users.filter((u) => u.is_public === true).length;
    const privateProfiles = users.length - publicProfiles;

    const eventsProximos = events.filter((e) => {
      const d = e?.fecha_inicio ? new Date(e.fecha_inicio) : null;
      return !!d && Number.isFinite(d.getTime()) && d >= new Date();
    }).length;

    const activeGroups = groups.filter((g) => {
      const created = g?.created_at ? new Date(g.created_at) : null;
      return !!created && Number.isFinite(created.getTime()) && created >= sevenDaysAgo;
    }).length;

    const actividad7d =
      messages.filter((m) => m?.created_at && new Date(m.created_at) >= sevenDaysAgo).length +
      groupMessages.filter((m) => m?.created_at && new Date(m.created_at) >= sevenDaysAgo).length;

    const followPendientes = follows.filter((f) => f?.status === "pending").length;
    const notificationsSinLeer = notifications.filter((n) => !n?.read_at).length;

    const registrosHoy = users.filter((u) => u?.created_at?.startsWith(today)).length;
    const mensajesHoy = messages.filter((m) => m?.created_at?.startsWith(today)).length;

    return {
      usersWithUsername,
      publicProfiles,
      privateProfiles,
      eventsProximos,
      activeGroups,
      actividad7d,
      followPendientes,
      notificationsSinLeer,
      registrosHoy,
      mensajesHoy,
    };
  }, [users, events, groups, messages, groupMessages, follows, notifications, today, sevenDaysAgo]);

  const totalPending = registrationRequests.length + pendingAccounts.length + pendingEducators.length;

  async function handleReviewAccount(targetUserId: string, approve: boolean) {
    if (!currentAccess.canOpenAdminPanel) return;
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ account_status: approve ? "activo" : "rechazado" })
        .eq("user_id", targetUserId);
      if (error) throw error;
      toast({
        title: approve ? "Cuenta aprobada" : "Cuenta rechazada",
        description: approve
          ? "El usuario ya puede acceder a la plataforma."
          : "La cuenta quedó marcada como rechazada.",
      });
      await fetchAdminData();
      await fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "No se pudo actualizar la cuenta.",
        variant: "destructive",
      });
    }
  }

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  async function fetchPendingEducators() {
    if (isLocalBackend()) return;
    const { data, error } = await supabase
      .from("notifications")
      .select("id, actor_id, recipient_id, type, entity_type, entity_id, data, created_at, read_at")
      .eq("type", "message")
      .eq("entity_type", "educator_permission_request")
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) {
      console.warn("Error fetching pending educators:", error.message);
      return;
    }
    const pending = (data || []).filter((n: any) => {
      const d = n?.data;
      if (!d) return false;
      const kind = typeof d === "string" ? JSON.parse(d).kind : d.kind;
      const status = typeof d === "string" ? JSON.parse(d).status : d.status;
      return kind === "educator_permission_request" && status === "pending";
    });
    setPendingEducators(pending);
  }

  useEffect(() => {
    if (isLocalBackend() || !currentAccess.canOpenAdminPanel) return;

    void fetchPendingEducators();

    const channel = supabase
      .channel("admin-notifs-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        () => {
          void fetchPendingEducators();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications" },
        () => {
          void fetchPendingEducators();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("Admin realtime notifications subscribed");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentAccess.canOpenAdminPanel]);

  useEffect(() => {
    if (isLocalBackend()) {
      void fetchLocalDashboardData();
      return;
    }

    fetchData();
    fetchAdminData();
  }, []);

  // Helper: resolve user_id to display name from loaded users array
  function resolveUserName(userId: string): string {
    const user = users.find((u) => u.user_id === userId);
    if (user) {
      return user.nombre_completo || user.username || user.email || userId.slice(0, 8);
    }
    return userId.slice(0, 8) + "…";
  }

  // Helper: get the other participant in a conversation (the receiver)
  function getConversationReceiver(message: any): string {
    const convMessages = messages.filter((m) => m.conversation_id === message.conversation_id);
    const otherSender = convMessages.find((m) => m.sender_id !== message.sender_id);
    if (otherSender) return resolveUserName(otherSender.sender_id);
    return "—";
  }

  // Admin: load full conversation
  async function loadAdminChat(conversationId: string) {
    setLoadingAdminChat(true);
    setAdminChatConvId(conversationId);
    try {
      // Load messages for this conversation
      const { data: msgs, error: msgsError } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (msgsError) throw msgsError;
      setAdminChatMessages(msgs || []);

      // Try to load participants
      const { data: participants } = await supabase
        .from("conversation_participants" as any)
        .select("user_id")
        .eq("conversation_id", conversationId);
      const parts = (participants || []).map((p: any) => ({
        userId: p.user_id,
        name: resolveUserName(p.user_id),
      }));
      setAdminChatParticipants(parts);
    } catch (error: any) {
      toast({
        title: "Error al cargar conversación",
        description: error?.message || "No se pudieron cargar los mensajes.",
        variant: "destructive",
      });
      setAdminChatMessages([]);
      setAdminChatParticipants([]);
    } finally {
      setLoadingAdminChat(false);
    }
  }

  function formatDate(value?: string | null) {
    if (!value) return "-";
    return new Date(value).toLocaleDateString("es-ES");
  }

  async function handleDeleteById(table: string, idField: string, id: string) {
    const { error } = await (supabase as any).from(table).delete().eq(idField, id);
    if (error) {
      toast({
        title: "No se pudo eliminar",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }
    toast({
      title: "Eliminado",
      description: "Registro eliminado correctamente.",
    });
    return true;
  }

  async function saveGroup() {
    if (!editGroup) return;
    setSaving(true);
    const payload = {
      name: editGroup.name,
      description: editGroup.description || null,
      cover_image: editGroup.cover_image || null,
    };
    const { error } = await supabase.from("groups").update(payload).eq("id", editGroup.id);
    if (error) {
      toast({ title: "No se pudo guardar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Grupo actualizado" });
      setEditGroup(null);
      if (isLocalBackend()) {
        await fetchLocalDashboardData();
      } else {
        await fetchAdminData();
      }
    }
    setSaving(false);
  }

  async function saveEvent() {
    if (!editEvent) return;
    setSaving(true);
    const payload = {
      titulo: editEvent.titulo,
      descripcion: editEvent.descripcion || null,
      lugar: editEvent.lugar || null,
      fecha_inicio: editEvent.fecha_inicio,
      fecha_fin: editEvent.fecha_fin || null,
    };
    const { error } = await supabase.from("eventos").update(payload).eq("id", editEvent.id);
    if (error) {
      toast({ title: "No se pudo guardar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Evento actualizado" });
      setEditEvent(null);
      if (isLocalBackend()) {
        await fetchLocalDashboardData();
      } else {
        await fetchAdminData();
      }
    }
    setSaving(false);
  }

  async function savePage() {
    if (!editPage) return;
    setSaving(true);
    const payload = {
      slug: editPage.slug,
      title: editPage.title,
      content: editPage.content || "",
      updated_at: new Date().toISOString(),
    };

    if (editPage.id) {
      const { error } = await supabase.from("site_pages").update(payload).eq("id", editPage.id);
      if (error) {
        toast({ title: "No se pudo guardar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Página actualizada" });
        setEditPage(null);
        if (isLocalBackend()) {
          await fetchLocalDashboardData();
        } else {
          await fetchAdminData();
        }
      }
    } else {
      const { data, error } = await supabase.from("site_pages").insert(payload).select("*").single();
      if (error) {
        toast({ title: "No se pudo crear", description: error.message, variant: "destructive" });
      } else {
        setPages((prev) => [data, ...prev]);
        toast({ title: "Página creada" });
        setEditPage(null);
      }
    }
    setSaving(false);
  }

  const unitReviewCount = sortedUsers.filter(needsInternalUnitReview).length;
  const filtered = sortedUsers.filter((u) => {
    if (showUnitReviewOnly && !needsInternalUnitReview(u)) return false;
    const query = search.toLowerCase();
    return (u.email || "").toLowerCase().includes(query)
      || (u.nombre_completo || "").toLowerCase().includes(query)
      || (u.username || "").toLowerCase().includes(query);
  });

  function handleEdit(u: any) {
    setEditUser(u);
    setEditData({
      user_id: u.user_id,
      email: u.email ?? "",
      nombre_completo: u.nombre_completo ?? "",
      username: u.username ?? "",
      role: u.role ?? "user",
      rol_adulto: u.rol_adulto ?? "",
      rama_que_educa: u.rama_que_educa ?? "",
      educador_aprobado: (u as any).educador_aprobado ?? false,
      educator_units: parseEducatorUnits(u.rama_que_educa),
    });
    setUsernameStatus("idle");
    setUsernameMessage("");
  }

  useEffect(() => {
    if (!editUser) return;

    if (!canEditIdentity) {
      setUsernameStatus("idle");
      setUsernameMessage("");
      return;
    }

    const raw = (editData.username || "").trim();
    if (!raw) {
      setUsernameStatus("idle");
      setUsernameMessage("");
      return;
    }

    const normalized = raw.toLowerCase();
    const usernameRegex = /^[a-z0-9._-]{3,30}$/;

    if (!usernameRegex.test(normalized)) {
      setUsernameStatus("invalid");
      setUsernameMessage("Formato inválido: 3-30 caracteres, letras, números, punto, guion o guion bajo.");
      return;
    }

    setUsernameStatus("checking");
    setUsernameMessage("Verificando disponibilidad...");

    const timer = setTimeout(async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("username", normalized)
        .maybeSingle();

      if (error) {
        setUsernameStatus("idle");
        setUsernameMessage("");
        return;
      }

      if (data && data.user_id !== editUser.user_id) {
        setUsernameStatus("taken");
        setUsernameMessage("Ese username ya está en uso.");
        return;
      }

      setUsernameStatus("available");
      setUsernameMessage("Username disponible.");
    }, 400);

    return () => clearTimeout(timer);
  }, [canEditIdentity, editData.username, editUser]);
  
  async function handleSaveEdit() {
    if (!editUser) return;
    if (!canManageEducators) {
      toast({
        title: "Sin permisos",
        description: "No tienes permisos para editar usuarios.",
        variant: "destructive",
      });
      return;
    }
    if (!currentAccess.isSuperAdmin && normalizeRole(editUser.role) === "admin") {
      toast({
        title: "Sin permisos",
        description: "Los moderadores no pueden editar la información de un administrador.",
        variant: "destructive",
      });
      return;
    }
    if (canEditIdentity && (usernameStatus === "taken" || usernameStatus === "invalid")) {
      toast({
        title: "No se pudo guardar",
        description: usernameMessage || "El username no es válido o ya está en uso.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const selectedUnits = Array.isArray(editData.educator_units)
        ? editData.educator_units.filter((unit: unknown): unit is EducatorUnit =>
            ["manada", "tropa", "pioneros", "rovers"].includes(String(unit)),
          )
        : [];

      const roleToSave = canManageRoles
        ? editData.role || "user"
        : editUser.role || "user";

      const adultRoleToSave = canManageEducators
        ? editData.rol_adulto || null
        : editUser.rol_adulto || null;

      const normalizedAdultRole = normalizeRoleText(adultRoleToSave);
      const isEducador =
        normalizedAdultRole === "educador/a" ||
        normalizedAdultRole === "educador" ||
        normalizedAdultRole === "educadora";

      if (isEducador && selectedUnits.length === 0) {
        toast({
          title: "Faltan unidades",
          description: "Debes seleccionar al menos una unidad para otorgar permisos de educador/a.",
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      const ramaQueEduca = canManageEducators
        ? isEducador
          ? selectedUnits.join(",")
          : null
        : editUser.rama_que_educa || null;

      if (canManageRoles) {
        try {
          const roleToSet = editData.role || "user";
          const currentRole = editUser.role || "user";
          if (roleToSet !== currentRole) {
            await updateUserRole({
              userId: editUser.user_id,
              newRole: roleToSet as "user" | "mod" | "admin",
            });
          }
        } catch (err: any) {
          toast({
            title: "No se pudo cambiar el rol",
            description: err?.message || "Error al actualizar el rol.",
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }

      if (canManageEducators && (
        adultRoleToSave !== (editUser.rol_adulto || null) ||
        ramaQueEduca !== (editUser.rama_que_educa || null) ||
        (editData.educador_aprobado ?? false) !== (editUser.educador_aprobado ?? false)
      )) {
        await apiFetch(`/v1/admin/users/${editUser.user_id}/educator-permissions`, {
          method: "PATCH",
          body: JSON.stringify({
            enabled: isEducador,
            units: selectedUnits,
            approved: isEducador && !!editData.educador_aprobado,
            adultRole: isEducador ? null : adultRoleToSave,
          }),
        });
      }

      if (canEditIdentity && (
        editData.nombre_completo !== editUser.nombre_completo ||
        editData.username !== editUser.username
      )) {
        await apiFetch(`/v1/admin/users/${editUser.user_id}/profile`, {
          method: "PATCH",
          body: JSON.stringify({
            nombre_completo: editData.nombre_completo,
            username: editData.username ? String(editData.username).toLowerCase() : null,
          }),
        });
      }

      setUsers((prev) => {
        const updated = prev.map((u) =>
          u.user_id === editUser.user_id
            ? {
                ...u,
                nombre_completo: canEditIdentity ? editData.nombre_completo : u.nombre_completo,
                username: canEditIdentity ? editData.username : u.username,
                rol_adulto: isEducador ? "Educador/a" : adultRoleToSave,
                rama_que_educa: ramaQueEduca,
                educador_aprobado: isEducador && !!editData.educador_aprobado,
                role: roleToSave,
              }
            : u,
        );
        computeStats(updated);
        return updated;
      });

      toast({
        title: "Cambios guardados",
        description: "El usuario fue actualizado correctamente.",
      });
      setEditUser(null);
      setEditData({});
    } catch (err: any) {
      toast({
        title: "Error inesperado",
        description: err?.message || "No se pudo guardar el usuario.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }
  
  async function handleDelete(id: string) {
    if (!canDeleteUsers) {
      toast({
        title: "Sin permisos",
        description: "Solo administradores y moderadores pueden eliminar usuarios.",
        variant: "destructive",
      });
      return;
    }
    if (!currentAccess.isSuperAdmin && normalizeRole(users.find((u) => u.user_id === id)?.role) === "admin") {
      toast({
        title: "Sin permisos",
        description: "Los moderadores no pueden eliminar administradores.",
        variant: "destructive",
      });
      return;
    }
    if (!window.confirm("¿Eliminar usuario? Esta acción no se puede deshacer.")) return;
    try {
      if (isLocalBackend()) {
        const { error } = await supabase.from("profiles").delete().eq("user_id", id);
        if (error) {
          toast({ title: "No se pudo eliminar", description: error.message, variant: "destructive" });
          return;
        }
      } else {
        const { data: { session } } = await supabase.auth.getSession();
        const baseUrl = import.meta.env.VITE_SUPABASE_URL || "";
        const res = await fetch(`${baseUrl}/functions/v1/admin-delete-user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token || ""}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
          },
          body: JSON.stringify({ userId: id }),
        });

        const result = await res.json();
        if (!res.ok) {
          toast({
            title: "No se pudo eliminar",
            description: result.error || "Error al eliminar usuario",
            variant: "destructive",
          });
          return;
        }
      }

      setUsers((prev) => {
        const updated = prev.filter((u) => u.user_id !== id);
        computeStats(updated);
        return updated;
      });
      toast({
        title: "Usuario eliminado",
        description: "El usuario fue eliminado correctamente.",
      });
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("Error al eliminar:", err);
      }
      toast({
        title: "Error inesperado",
        description: "No se pudo eliminar el usuario.",
        variant: "destructive",
      });
    }
  }
  
  function exportCSV() {
    const header = ["ID", "Email", "Nombre", "Username", "Rol", "Fecha de registro"];
    const rows = sortedUsers.map((u) => {
      const normalized = normalizeRoleText(u.rol_adulto);
      const role =
        normalized === "educador/a" || normalized === "educador" || normalized === "educadora"
          ? "educador/a"
          : u.role || "user";
      return [u.user_id, u.email, u.nombre_completo, u.username, role, u.created_at?.slice(0, 10)];
    });
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv; charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const setInternalAccess = async (userId: string, enabled: boolean, unit: string | null) => {
    setUpdatingInternalAccessId(userId);
    try {
      await apiFetch(`/v1/admin/users/${userId}/internal-access`, {
        method: "PATCH",
        body: JSON.stringify({ enabled, unit }),
      });
      setUsers((current) => current.map((item) =>
        item.user_id === userId ? { ...item, internal_access: enabled, internal_unit: enabled ? unit : null } : item,
      ));
      setInternalUnits((current) => {
        const next = { ...current };
        delete next[userId];
        return next;
      });
      toast({ title: enabled ? "Unidad y acceso interno guardados" : "Acceso interno retirado" });
    } catch (error) {
      toast({ title: "No se pudo cambiar el acceso", description: error instanceof Error ? error.message : "Intenta nuevamente.", variant: "destructive" });
    } finally {
      setUpdatingInternalAccessId(null);
    }
  };

  const selectedInternalUnit = (user: { user_id: string; internal_unit?: string | null }): string | null => {
    const unit = internalUnits[user.user_id] ?? user.internal_unit;
    return isSupportedInternalUnit(unit) ? unit ?? null : null;
  };

  const getRoleBadge = (role: string, rolAdulto?: string | null) => {
    const normalized = normalizeRoleText(rolAdulto);
    const isEducador =
      normalized === "educador/a" ||
      normalized === "educador" ||
      normalized === "educadora";

    if (role === "admin") {
      return <Badge className="bg-red-600 hover:bg-red-700 text-white">Admin Supremo</Badge>;
    }
    if (role === "mod") {
      return <Badge className="bg-violet-600 hover:bg-violet-700 text-white">Mod</Badge>;
    }
    if (isEducador) {
      return <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white">Educador/a</Badge>;
    }
    if (normalized === "miembro del comite") {
      return <Badge variant="outline">Miembro del Comité</Badge>;
    }
    if (normalized === "familiar de scout") {
      return <Badge variant="outline">Familiar</Badge>;
    }
    return <Badge variant="secondary">User</Badge>;
  };

  return (
    <div className="ng-admin-dashboard min-h-screen p-3 sm:p-5 md:p-8 animate-in fade-in duration-500">
      <div className="ng-admin-dashboard__content max-w-7xl mx-auto space-y-6 sm:space-y-8 md:space-y-10">
        {/* Header */}
        <Card className="ng-admin-dashboard__overview relative overflow-hidden border-0 bg-background/60 backdrop-blur-xl shadow-lg ring-1 ring-border/50">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-transparent pointer-events-none" />
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/10 blur-3xl rounded-full pointer-events-none" />
          <CardContent className="p-6 sm:p-8 relative z-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-2 ring-1 ring-primary/20">
                  <Shield className="w-4 h-4" /> Centro de Control
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground">
                  Panel de <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Administración</span>
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground font-medium max-w-xl">
                  Gestiona usuarios, contenido, métricas y configuración global del sistema desde un solo lugar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentAccess.isSuperAdmin ? (
                  <Badge className="bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 border-red-500/20 text-sm px-3 py-1 shadow-sm backdrop-blur-sm">Admin Supremo</Badge>
                ) : currentAccess.isMod ? (
                  <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border-amber-500/20 text-sm px-3 py-1 shadow-sm backdrop-blur-sm">Moderador</Badge>
                ) : null}
                <Badge variant="default" className="text-sm px-3 py-1 shadow-sm">Usuarios: {stats.total}</Badge>
                {totalPending > 0 && (
                  <Badge variant="default" className="border-amber-500/20 bg-amber-500/10 px-3 py-1 text-sm text-amber-700 shadow-sm dark:text-amber-300">
                    {totalPending} pendiente{totalPending !== 1 ? "s" : ""}
                  </Badge>
                )}
              </div>
            </div>
            <p className="mt-6 text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg border inline-block">
              {currentAccess.isSuperAdmin
                ? "💡 Tienes control total: roles, permisos de educador y eliminación de usuarios."
                : "💡 Como mod puedes gestionar permisos de educador por unidad, sin control total de roles."}
            </p>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="ng-admin-dashboard__stats grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          <Card className="relative overflow-hidden border-0 bg-background/60 backdrop-blur-sm shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ring-1 ring-border">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-2xl rounded-full -mr-16 -mt-16 pointer-events-none transition-all duration-500 group-hover:bg-blue-500/20" />
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                Usuarios Totales
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-black tracking-tight">{stats.total}</div>
              <p className="text-xs text-muted-foreground font-medium mt-1">Cuentas registradas</p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-0 bg-background/60 backdrop-blur-sm shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ring-1 ring-border">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-2xl rounded-full -mr-16 -mt-16 pointer-events-none transition-all duration-500 group-hover:bg-red-500/20" />
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <div className="p-2 rounded-lg bg-red-500/10 text-red-500">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                Administradores
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-black tracking-tight">{stats.admins}</div>
              <p className="text-xs text-muted-foreground font-medium mt-1">Personal con acceso</p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-0 bg-background/60 backdrop-blur-sm shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ring-1 ring-border sm:col-span-2 md:col-span-1">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-2xl rounded-full -mr-16 -mt-16 pointer-events-none transition-all duration-500 group-hover:bg-emerald-500/20" />
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                Registrados Hoy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-black tracking-tight">{stats.registradosHoy}</div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Actividad reciente
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            const nextTab = value as AdminDashboardTab;
            setActiveTab(nextTab);
            onTabChange?.(nextTab);
          }}
          className="w-full mt-8"
        >
          <div className="flex justify-start sm:justify-center mb-6 sm:mb-8 pb-2 overflow-x-auto overflow-y-hidden custom-scrollbar scrollbar-hide -mx-3 sm:mx-0 px-3 sm:px-0">
            <TabsList className="gap-1 sm:gap-2 rounded-xl sm:rounded-2xl border-0 bg-background/60 backdrop-blur-md p-1 shadow-sm sm:p-1.5 sm:shadow-md ring-1 ring-border/50 h-auto">
              <TabsTrigger value="overview" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Resumen</span>
                <span className="sm:hidden">Inicio</span>
              </TabsTrigger>
              <TabsTrigger value="users" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Usuarios
              </TabsTrigger>
              {!isLocalBackend() && (
                <TabsTrigger value="requests" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                  <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Solicitudes</span>
                  <span className="sm:hidden">Revs</span>
                  {totalPending > 0 && <Badge variant="destructive" className="ml-0.5 h-4 sm:h-5 px-1 sm:px-1.5 text-[10px] sm:text-[11px] font-bold rounded-full">{totalPending}</Badge>}
                </TabsTrigger>
              )}
              <TabsTrigger value="groups" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Grupos
              </TabsTrigger>
              <TabsTrigger value="events" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Eventos
              </TabsTrigger>
              <TabsTrigger value="messages" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <MessagesSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Msgs</span>
                <span className="sm:hidden">Chat</span>
              </TabsTrigger>
              <TabsTrigger value="pages" className="text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 gap-1 sm:gap-2 rounded-lg sm:rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all duration-300">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Páginas</span>
                <span className="sm:hidden">Pág</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview">
            {isLocalBackend() && (
              <Card className="mb-4 border-dashed border-amber-400/60 bg-amber-50/40 dark:bg-amber-950/20">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Users className="h-4 w-4" />
                    Aprobaciones y usuarios de test
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 lg:grid-cols-2">
                      
                    <div className="space-y-3 rounded-xl border bg-background/80 p-4">
                      <p className="text-sm font-medium">Crear usuario de test</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="test-user-nombre">Nombre</Label>
                          <Input id="test-user-nombre" value={testUserNombre} onChange={(e) => setTestUserNombre(e.target.value)} placeholder="Pepe" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-user-apellido">Apellido</Label>
                          <Input id="test-user-apellido" value={testUserApellido} onChange={(e) => setTestUserApellido(e.target.value)} placeholder="González" />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="test-user-email">Email</Label>
                          <Input id="test-user-email" type="email" value={testUserEmail} onChange={(e) => setTestUserEmail(e.target.value)} placeholder="test@email.com" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-user-password">Contraseña</Label>
                          <Input id="test-user-password" type="text" value={testUserPassword} onChange={(e) => setTestUserPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-user-status">Estado inicial</Label>
                          <Select value={testUserStatus} onValueChange={(value) => setTestUserStatus(value as typeof testUserStatus)}>
                            <SelectTrigger id="test-user-status">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="activo">Activo</SelectItem>
                              <SelectItem value="pendiente_email">Pendiente email</SelectItem>
                              <SelectItem value="pendiente_aprobacion">Pendiente aprobación</SelectItem>
                              <SelectItem value="rechazado">Rechazado</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button className="w-full" onClick={handleCreateTestUser}>
                        Crear usuario de test
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
              <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-background to-muted/20 hover:shadow-lg transition-all duration-300">
                <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full" />
                <CardHeader className="pb-2 relative">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Actividad 7 días</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">{extraStats.actividad7d}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Posts + comentarios + mensajes</p>
                </CardContent>
              </Card>
              <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-background to-muted/20 hover:shadow-lg transition-all duration-300">
                <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rounded-bl-full" />
                <CardHeader className="pb-2 relative">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Notificaciones</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-600 to-amber-500/70 bg-clip-text">{extraStats.notificationsSinLeer}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Sin leer</p>
                </CardContent>
              </Card>
              <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-background to-muted/20 hover:shadow-lg transition-all duration-300">
                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 rounded-bl-full" />
                <CardHeader className="pb-2 relative">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Follows</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-blue-600 to-blue-500/70 bg-clip-text">{extraStats.followPendientes}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Pendientes</p>
                </CardContent>
              </Card>
              <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-background to-muted/20 hover:shadow-lg transition-all duration-300">
                <div className="absolute top-0 right-0 w-16 h-16 bg-green-500/5 rounded-bl-full" />
                <CardHeader className="pb-2 relative">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Eventos</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-green-600 to-green-500/70 bg-clip-text">{extraStats.eventsProximos}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Próximos</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card className="border-border/50 bg-gradient-to-br from-background via-background to-muted/20">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg font-bold">Distribución de perfiles</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        Públicos
                      </span>
                      <span className="font-semibold">{extraStats.publicProfiles}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted/50 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-700"
                        style={{ width: `${users.length ? (extraStats.publicProfiles / users.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-slate-500" />
                        Privados
                      </span>
                      <span className="font-semibold">{extraStats.privateProfiles}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted/50 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-slate-500 to-slate-400 rounded-full transition-all duration-700"
                        style={{ width: `${users.length ? (extraStats.privateProfiles / users.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/30 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Con username</span>
                    <span className="font-medium text-foreground">{extraStats.usersWithUsername} / {users.length}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-background via-background to-muted/20">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg font-bold">Pulso del día</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative group rounded-xl border border-border/50 bg-gradient-to-br from-background to-primary/5 p-4 hover:shadow-md transition-all duration-300">
                      <div className="absolute top-2 right-2 w-8 h-8 bg-primary/5 rounded-full" />
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Registros</p>
                      <p className="text-2xl sm:text-3xl font-black mt-1 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">{extraStats.registrosHoy}</p>
                    </div>
                    <div className="relative group rounded-xl border border-border/50 bg-gradient-to-br from-background to-green-500/5 p-4 hover:shadow-md transition-all duration-300">
                      <div className="absolute top-2 right-2 w-8 h-8 bg-green-500/5 rounded-full" />
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Mensajes</p>
                      <p className="text-2xl sm:text-3xl font-black mt-1 bg-gradient-to-r from-green-600 to-green-500/70 bg-clip-text text-transparent">{extraStats.mensajesHoy}</p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-border/30 rounded-lg bg-muted/20 p-3">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">Grupos recientes (7 días):</span> {extraStats.activeGroups}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          <TabsContent value="requests">
            <Card className="border-border/50 bg-gradient-to-br from-background via-background to-muted/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <UserCheck className="w-4 h-4 text-primary" />
                  Solicitudes de Registro ({totalPending})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* NEW: Registration Requests (new flow) */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-1 h-5 bg-green-500 rounded-full" />
                    <h3 className="text-sm font-bold">Nuevas Solicitudes ({registrationRequests.length})</h3>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {registrationRequests.length === 0 ? (
                      <div className="col-span-full text-center py-8">
                        <UserCheck className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-sm text-muted-foreground">No hay solicitudes nuevas.</p>
                      </div>
                    ) : (
                      registrationRequests.map((req) => (
                        <div key={req.id} className="group relative overflow-hidden rounded-xl border border-green-500/30 bg-background/80 p-4 space-y-3 hover:shadow-lg hover:border-green-500/40 transition-all duration-300">
                          <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/5 rounded-bl-full" />
                          <div className="relative">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-sm">{req.nombre} {req.apellido}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{req.email}</p>
                              </div>
                              <Badge variant="outline" className="border-green-500/30 text-green-600 bg-green-500/5">
                                {req.provider === 'google' ? 'Google' : 'Email'}
                              </Badge>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-2">
                              <Badge variant="secondary" className="text-[11px]">{req.tipo_relacion}</Badge>
                              {req.rama && <Badge variant="secondary" className="text-[11px]">{req.rama}</Badge>}
                            </div>
                            {req.nombre_scout_relacionado && (
                              <p className="text-xs text-muted-foreground italic mt-2 p-2 rounded-lg bg-muted/30">
                                Referencia: {req.nombre_scout_relacionado}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-border/30">
                            <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={() => handleApproveRegistration(req.id, "approve")}>
                              <UserCheck className="w-3.5 h-3.5" />
                              Aprobar
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleApproveRegistration(req.id, "reject")}>
                              <UserX className="w-3.5 h-3.5" />
                              Rechazar
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Cuentas pendientes de aprobación */}
                <div className="pt-6 border-t border-border/30">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-1 h-5 bg-amber-500 rounded-full" />
                    <h3 className="text-sm font-bold">Cuentas pendientes de aprobación ({pendingAccounts.length})</h3>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {pendingAccounts.length === 0 ? (
                      <div className="col-span-full text-center py-8">
                        <UserCheck className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-sm text-muted-foreground">No hay cuentas pendientes.</p>
                      </div>
                    ) : (
                      pendingAccounts.map((account: any) => (
                        <div key={account.user_id} className="group relative overflow-hidden rounded-xl border border-amber-500/30 bg-background/80 p-4 space-y-3 hover:shadow-lg hover:border-amber-500/40 transition-all duration-300">
                          <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/5 rounded-bl-full" />
                          <div className="relative">
                            <p className="font-semibold text-sm">{account.nombre_completo || account.username || "Sin nombre"}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{account.email}</p>
                            {account.created_at && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Registro: {new Date(account.created_at).toLocaleDateString("es-ES")}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-border/30">
                            <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={() => handleReviewAccount(account.user_id, true)}>
                              <UserCheck className="w-3.5 h-3.5" />
                              Aprobar
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleReviewAccount(account.user_id, false)}>
                              <UserX className="w-3.5 h-3.5" />
                              Rechazar
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Educadores Pendientes */}
                <div className="pt-6 border-t border-border/30">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-1 h-5 bg-blue-500 rounded-full" />
                    <h3 className="text-sm font-bold">Permisos de Educador ({pendingEducators.length})</h3>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {pendingEducators.length === 0 ? (
                      <div className="col-span-full text-center py-8">
                        <Users className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-sm text-muted-foreground">No hay solicitudes de educador.</p>
                      </div>
                    ) : (
                      pendingEducators.map((n: any) => {
                        const d = n.data || {};
                        const units = Array.isArray(d.requested_units) ? d.requested_units.join(", ") : "";
                        return (
                          <div key={n.id} className="group relative overflow-hidden rounded-xl border border-border/50 bg-background/80 p-4 space-y-3 hover:shadow-lg hover:border-blue-500/20 transition-all duration-300">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/5 rounded-bl-full" />
                            <div className="relative">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-semibold text-sm">{d.requester_name || "Educador/a"}</p>
                                  {d.note && (
                                    <p className="text-xs text-muted-foreground italic mt-1">"{d.note}"</p>
                                  )}
                                </div>
                                <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                                  Pendiente
                                </Badge>
                              </div>
                              {units && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  <span className="font-medium">Unidades:</span> {units}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-border/30">
                              <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={async () => {
                                const requesterId = n.actor_id;
                                const units = d.requested_units || [];
                                const { error } = await (supabase.rpc as any)("simple_review_educator_permission", {
                                  p_requester_id: requesterId,
                                  p_approve: true,
                                  p_units: units,
                                  p_note: "Aprobado por panel admin"
                                });
                                if (error) {
                                  toast({ title: "Error", description: error.message, variant: "destructive" });
                                  return;
                                }
                                toast({ title: "Permisos aprobados", description: `Unidades asignadas: ${units.join(", ")}` });
                                await fetchPendingEducators();
                                await fetchAdminData();
                              }}>
                                <UserCheck className="w-3.5 h-3.5" />
                                Aprobar
                              </Button>
                              <Button size="sm" variant="destructive" onClick={async () => {
                                const { error } = await (supabase.rpc as any)("simple_review_educator_permission", {
                                  p_requester_id: n.actor_id,
                                  p_approve: false,
                                  p_units: [],
                                  p_note: "Rechazado por panel admin"
                                });
                                if (error) {
                                  toast({ title: "Error", description: error.message, variant: "destructive" });
                                  return;
                                }
                                toast({ title: "Solicitud rechazada" });
                                await fetchPendingEducators();
                                await fetchAdminData();
                              }}>
                                <UserX className="w-3.5 h-3.5" />
                                Rechazar
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="users">
            {currentAccess.isSuperAdmin && (unitReviewCount > 0 || showUnitReviewOnly) && (
              <div className="mb-4 flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-foreground">{unitReviewCount > 0 ? `${unitReviewCount} cuenta${unitReviewCount !== 1 ? "s" : ""} con unidad por revisar` : "No quedan cuentas con unidad por revisar"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Confirma la unidad con el equipo antes de asignarla. La asignación habilita el acceso a sus documentos internos.</p>
                </div>
                <Button type="button" variant={showUnitReviewOnly ? "default" : "outline"} aria-pressed={showUnitReviewOnly} onClick={() => setShowUnitReviewOnly((value) => !value)} className="shrink-0">
                  {showUnitReviewOnly ? "Ver todos" : "Ver pendientes"}
                </Button>
              </div>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 md:gap-4 mb-4 sm:mb-6">
              <div className="relative w-full sm:max-w-md">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por email, nombre o usuario..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 text-xs sm:text-sm"
                />
              </div>
              <Button onClick={exportCSV} className="gap-2 whitespace-nowrap text-xs sm:text-sm w-full sm:w-auto">
                <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Exportar CSV</span>
                <span className="sm:hidden">Exportar</span>
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base sm:text-lg">
                  <span>Usuarios ({filtered.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-xs sm:text-sm text-muted-foreground">Cargando usuarios...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Email</th>
                          <th className="text-left p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Nombre</th>
                          <th className="text-left p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Usuario</th>
                          <th className="text-left p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Rol</th>
                          <th className="text-left p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Acceso interno</th>
                          <th className="text-right p-2 sm:p-3 font-semibold text-muted-foreground text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-8 text-xs sm:text-sm text-muted-foreground">
                              {showUnitReviewOnly ? "No hay cuentas pendientes que coincidan con la búsqueda" : "No se encontraron usuarios"}
                            </td>
                          </tr>
                        ) : (
                          filtered.map((u) => (
                            <tr key={u.user_id} className="border-b hover:bg-muted/50 transition-colors">
                              <td className="p-2 sm:p-3 font-medium text-xs sm:text-sm truncate">{u.email || "-"}</td>
                              <td className="p-2 sm:p-3 text-xs sm:text-sm truncate">{u.nombre_completo || "-"}</td>
                              <td className="p-2 sm:p-3 text-xs sm:text-sm text-muted-foreground truncate">{u.username || "-"}</td>
                              <td className="p-2 sm:p-3 text-xs sm:text-sm">
                                 {getRoleBadge(u.role || "user", u.rol_adulto)}
                              </td>
                              <td className="p-2 sm:p-3">
                                {currentAccess.isSuperAdmin && u.account_status === "activo" ? (
                                  <div className="flex flex-wrap items-center gap-2">
                                    {u.internal_access && !u.internal_unit && !needsInternalUnitReview(u) ? (
                                      <Badge variant="secondary">Acceso por rol</Badge>
                                    ) : (
                                      <>
                                        {needsInternalUnitReview(u) && <Badge variant="outline" className="border-amber-500/50 text-amber-800 dark:text-amber-300">Unidad por revisar</Badge>}
                                        <Select value={selectedInternalUnit(u) ?? ""} onValueChange={(value) => setInternalUnits((current) => ({ ...current, [u.user_id]: value }))}>
                                          <SelectTrigger aria-label={`Unidad de ${u.nombre_completo || u.email}`} className="h-8 w-32"><SelectValue placeholder="Unidad" /></SelectTrigger>
                                          <SelectContent><SelectItem value="lobatos">Manada</SelectItem><SelectItem value="tropa">Tropa</SelectItem><SelectItem value="pioneros">Pioneros</SelectItem><SelectItem value="rover">Rovers</SelectItem></SelectContent>
                                        </Select>
                                        <Button size="sm" variant="default"
                                          disabled={!selectedInternalUnit(u) || (u.internal_access && selectedInternalUnit(u) === u.internal_unit) || updatingInternalAccessId === u.user_id}
                                          onClick={() => void setInternalAccess(u.user_id, true, selectedInternalUnit(u))}>
                                          {u.internal_access ? "Guardar unidad" : "Habilitar"}
                                        </Button>
                                      </>
                                    )}
                                    {u.internal_access && <Button size="sm" variant="outline" disabled={updatingInternalAccessId === u.user_id} onClick={() => void setInternalAccess(u.user_id, false, null)}>Retirar</Button>}
                                  </div>
                                ) : <Badge variant="secondary">{u.internal_access ? "Habilitado" : "Público"}</Badge>}
                              </td>
                              <td className="p-2 sm:p-3 text-right">
                                <div className="flex gap-1 sm:gap-2 justify-end flex-wrap">
                                   <Button
                                     size="sm"
                                     variant="outline"
                                     onClick={() => handleEdit(u)}
                                     disabled={!currentAccess.isSuperAdmin && normalizeRole(u.role) === "admin"}
                                     className="gap-1 text-xs h-8 px-2"
                                   >
                                    <Edit2 className="w-3 h-3" />
                                    <span className="hidden sm:inline">Editar</span>
                                  </Button>
                                  {canDeleteUsers && (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDelete(u.user_id)}
                                      className="gap-1 text-xs h-8 px-2"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="groups">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Layers className="w-4 h-4" />
                  Grupos ({groups.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAdmin ? (
                  <div className="py-8 text-xs sm:text-sm text-muted-foreground">Cargando grupos...</div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 text-xs">Nombre</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden md:table-cell">Descripción</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden lg:table-cell">Creador</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Creado</th>
                          <th className="text-right p-2 sm:p-3 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groups.map((g) => (
                          <tr key={g.id} className="border-b hover:bg-muted/50">
                            <td className="p-2 sm:p-3 font-medium text-xs sm:text-sm truncate">{g.name}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm text-muted-foreground hidden md:table-cell truncate">{g.description || "-"}</td>
                            <td className="p-2 sm:p-3 text-xs text-muted-foreground hidden lg:table-cell truncate">{g.creator_id}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm">{formatDate(g.created_at)}</td>
                            <td className="p-2 sm:p-3 text-right">
                              <div className="flex gap-1 sm:gap-2 justify-end">
                                <Button size="sm" variant="outline" onClick={() => setEditGroup(g)} className="text-xs h-8 px-2">
                                  <Edit2 className="w-3 h-3" />
                                  <span className="hidden sm:inline ml-1">Editar</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={async () => {
                                    const ok = await handleDeleteById("groups", "id", g.id);
                                    if (ok) setGroups((prev) => prev.filter((x) => x.id !== g.id));
                                  }}
                                  className="text-xs h-8 px-2"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <CalendarDays className="w-4 h-4" />
                  Eventos ({events.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAdmin ? (
                  <div className="py-8 text-xs sm:text-sm text-muted-foreground">Cargando eventos...</div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 text-xs">Título</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden md:table-cell">Lugar</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Inicio</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden sm:table-cell">Fin</th>
                          <th className="text-right p-2 sm:p-3 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {events.map((e) => (
                          <tr key={e.id} className="border-b hover:bg-muted/50">
                            <td className="p-2 sm:p-3 font-medium text-xs sm:text-sm truncate">{e.titulo}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm hidden md:table-cell text-muted-foreground">{e.lugar || "—"}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm">{formatDate(e.fecha_inicio)}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm hidden sm:table-cell">{formatDate(e.fecha_fin)}</td>
                            <td className="p-2 sm:p-3 text-right">
                              <div className="flex gap-1 sm:gap-2 justify-end">
                                <Button size="sm" variant="outline" onClick={() => setEditEvent(e)} className="text-xs h-8 px-2">
                                  <Edit2 className="w-3 h-3" />
                                  <span className="hidden sm:inline ml-1">Editar</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={async () => {
                                    const ok = await handleDeleteById("eventos", "id", e.id);
                                    if (ok) setEvents((prev) => prev.filter((x) => x.id !== e.id));
                                  }}
                                  className="text-xs h-8 px-2"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="messages">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <MessagesSquare className="w-4 h-4" />
                  Mensajes Directos ({messages.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAdmin ? (
                  <div className="py-8 text-xs sm:text-sm text-muted-foreground">Cargando mensajes...</div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 text-xs">Remitente</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden md:table-cell">Receptor</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Contenido</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden sm:table-cell">Fecha</th>
                          <th className="text-right p-2 sm:p-3 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {messages.map((m) => (
                          <tr key={m.id} className="border-b hover:bg-muted/50">
                            <td className="p-2 sm:p-3 text-xs sm:text-sm truncate max-w-[120px]" title={m.sender_id}>
                              <span className="font-medium">{resolveUserName(m.sender_id)}</span>
                            </td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm text-muted-foreground hidden md:table-cell truncate max-w-[120px]">
                              {getConversationReceiver(m)}
                            </td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm truncate max-w-[200px]">{String(m.content).slice(0, 50)}{String(m.content).length > 50 ? "…" : ""}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm hidden sm:table-cell">{formatDate(m.created_at)}</td>
                            <td className="p-2 sm:p-3 text-right">
                              <div className="flex gap-1 justify-end">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => loadAdminChat(m.conversation_id)}
                                  className="text-xs h-8 px-2 gap-1"
                                  title="Ver conversación completa"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span className="hidden sm:inline">Chat</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={async () => {
                                    const ok = await handleDeleteById("messages", "id", m.id);
                                    if (ok) setMessages((prev) => prev.filter((x) => x.id !== m.id));
                                  }}
                                  className="text-xs h-8 px-2"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="groupMessages">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <MessagesSquare className="w-4 h-4" />
                  Mensajes de Grupo ({groupMessages.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAdmin ? (
                  <div className="py-8 text-xs sm:text-sm text-muted-foreground">Cargando mensajes de grupo...</div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 text-xs hidden lg:table-cell">Grupo</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden md:table-cell">Remitente</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Contenido</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Fecha</th>
                          <th className="text-right p-2 sm:p-3 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupMessages.map((m) => (
                          <tr key={m.id} className="border-b hover:bg-muted/50">
                            <td className="p-2 sm:p-3 text-xs text-muted-foreground hidden lg:table-cell truncate">{m.group_id}</td>
                            <td className="p-2 sm:p-3 text-xs text-muted-foreground hidden md:table-cell truncate">{m.sender_id}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm truncate">{String(m.content).slice(0, 40)}...</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm">{formatDate(m.created_at)}</td>
                            <td className="p-2 sm:p-3 text-right">
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={async () => {
                                  const ok = await handleDeleteById("group_messages", "id", m.id);
                                  if (ok) setGroupMessages((prev) => prev.filter((x) => x.id !== m.id));
                                }}
                                className="text-xs h-8 px-2"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pages">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-base sm:text-lg">
                  <span className="flex items-center gap-2"><FileText className="w-4 h-4" />Páginas ({pages.length})</span>
                  <Button size="sm" onClick={() => setEditPage({ slug: "", title: "", content: "" })} className="text-xs w-full sm:w-auto">
                    Nueva página
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAdmin ? (
                  <div className="py-8 text-xs sm:text-sm text-muted-foreground">Cargando páginas...</div>
                ) : (
                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-max">
                      <thead>
                        <tr className="border-b bg-muted/50 sticky top-0">
                          <th className="text-left p-2 sm:p-3 text-xs">Slug</th>
                          <th className="text-left p-2 sm:p-3 text-xs hidden sm:table-cell">Título</th>
                          <th className="text-left p-2 sm:p-3 text-xs">Actualizado</th>
                          <th className="text-right p-2 sm:p-3 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pages.map((p) => (
                          <tr key={p.id} className="border-b hover:bg-muted/50">
                            <td className="p-2 sm:p-3 font-medium text-xs sm:text-sm truncate">{p.slug}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm hidden sm:table-cell truncate">{p.title || "-"}</td>
                            <td className="p-2 sm:p-3 text-xs sm:text-sm">{formatDate(p.updated_at)}</td>
                            <td className="p-2 sm:p-3 text-right">
                              <div className="flex gap-1 sm:gap-2 justify-end">
                                <Button size="sm" variant="outline" onClick={() => setEditPage(p)} className="text-xs h-8 px-2">
                                  <Edit2 className="w-3 h-3" />
                                  <span className="hidden sm:inline ml-1">Editar</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={async () => {
                                    const ok = await handleDeleteById("site_pages", "id", p.id);
                                    if (ok) setPages((prev) => prev.filter((x) => x.id !== p.id));
                                  }}
                                  className="text-xs h-8 px-2"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>


        </Tabs>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editUser} onOpenChange={(open) => !open && !saving && setEditUser(null)}>
        <DialogContent className="max-w-xs sm:max-w-md w-11/12">
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
          </DialogHeader>
          {editUser && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={editData.email || ""}
                  className="mt-1"
                  disabled
                />
              </div>
              <div>
                <Label htmlFor="nombre">Nombre Completo</Label>
                <Input
                  id="nombre"
                  value={editData.nombre_completo || ""}
                  onChange={(e) => setEditData({ ...editData, nombre_completo: e.target.value })}
                  className="mt-1"
                  disabled={saving || !canEditIdentity}
                />
              </div>
              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={editData.username || ""}
                  onChange={(e) => setEditData({ ...editData, username: e.target.value.toLowerCase() })}
                  className="mt-1"
                  disabled={saving || !canEditIdentity}
                />
                {usernameStatus !== "idle" && (
                  <p
                    className={
                      "mt-2 text-xs " +
                      (usernameStatus === "available"
                        ? "text-green-600"
                        : usernameStatus === "checking"
                          ? "text-muted-foreground"
                          : "text-destructive")
                    }
                  >
                    {usernameMessage}
                  </p>
                )}
                {!canEditIdentity && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Solo el admin supremo puede editar nombre y username.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="role">Rol</Label>
                <Select
                  value={editData.role || "user"}
                  onValueChange={(value) => setEditData({ ...editData, role: value })}
                  disabled={saving || !canManageRoles}
                >
                  <SelectTrigger id="role" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Usuario Normal</SelectItem>
                    <SelectItem value="mod">Moderador</SelectItem>
                    {currentAccess.isSuperAdmin && (
                      <SelectItem value="admin">Admin Supremo</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {!canManageRoles && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Solo admin o moderador pueden cambiar roles.
                  </p>
                )}
                {!currentAccess.isSuperAdmin && canManageRoles && editData.role === "admin" && (
                  <p className="mt-2 text-xs text-destructive">
                    Los moderadores no pueden asignar rol admin.
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="rol-adulto">Rol adulto (área de miembros)</Label>
                <Select
                  value={editData.rol_adulto || "none"}
                  onValueChange={(value) => {
                    const nextRole = value === "none" ? "" : value;
                    const isEducator =
                      normalizeRoleText(nextRole) === "educador/a" ||
                      normalizeRoleText(nextRole) === "educador" ||
                      normalizeRoleText(nextRole) === "educadora";

                    setEditData({
                      ...editData,
                      rol_adulto: nextRole,
                      educator_units: isEducator ? editData.educator_units || [] : [],
                      rama_que_educa: isEducator
                        ? (editData.educator_units || []).join(",")
                        : "",
                    });
                  }}
                  disabled={saving || !canManageEducators}
                >
                  <SelectTrigger id="rol-adulto" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin rol adulto</SelectItem>
                    <SelectItem value="Educador/a">Educador/a</SelectItem>
                    <SelectItem value="Miembro del Comite">Miembro del Comité</SelectItem>
                    <SelectItem value="Familiar de Scout">Familiar de Scout</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(normalizeRoleText(editData.rol_adulto) === "educador/a" ||
                normalizeRoleText(editData.rol_adulto) === "educador" ||
                normalizeRoleText(editData.rol_adulto) === "educadora") && (
                <>
                  <div>
                    <Label>Unidades habilitadas para educador/a</Label>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {EDUCATOR_UNIT_OPTIONS.map((option) => {
                        const selected: EducatorUnit[] = Array.isArray(editData.educator_units)
                          ? editData.educator_units
                          : [];
                        const isSelected = selected.includes(option.value);

                        return (
                          <Button
                            key={option.value}
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            className="justify-start"
                            onClick={() => {
                              const nextUnits = isSelected
                                ? selected.filter((unit) => unit !== option.value)
                                : [...selected, option.value];
                              setEditData({
                                ...editData,
                                educator_units: nextUnits,
                                rama_que_educa: nextUnits.join(","),
                              });
                            }}
                            disabled={saving || !canManageEducators}
                          >
                            {option.label}
                          </Button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      El usuario podrá gestionar y comunicarse como educador/a en las unidades seleccionadas.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <Label className="text-sm font-medium">Educador/a aprobado/a</Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        {editData.educador_aprobado
                          ? "Tiene acceso al dashboard de coordinador"
                          : "Sin acceso al dashboard de coordinador"}
                      </p>
                    </div>
                    <Switch
                      checked={!!editData.educador_aprobado}
                      onCheckedChange={(checked) =>
                        setEditData({ ...editData, educador_aprobado: checked })
                      }
                      disabled={saving || !canManageEducators}
                    />
                  </div>
                </>
              )}
            </div>
          )}
          <DialogFooter className="flex gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setEditUser(null)} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              {saving ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Group Dialog */}
      <Dialog open={!!editGroup} onOpenChange={(open) => !open && !saving && setEditGroup(null)}>
        <DialogContent className="max-w-xs sm:max-w-md w-11/12">
          <DialogHeader>
            <DialogTitle>Editar Grupo</DialogTitle>
          </DialogHeader>
          {editGroup && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <Label htmlFor="group-name">Nombre</Label>
                <Input
                  id="group-name"
                  value={editGroup.name || ""}
                  onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="group-desc">Descripción</Label>
                <Textarea
                  id="group-desc"
                  value={editGroup.description || ""}
                  onChange={(e) => setEditGroup({ ...editGroup, description: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setEditGroup(null)} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={saveGroup} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              {saving ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog */}
      <Dialog open={!!editEvent} onOpenChange={(open) => !open && !saving && setEditEvent(null)}>
        <DialogContent className="max-w-xs sm:max-w-md w-11/12">
          <DialogHeader>
            <DialogTitle>Editar Evento</DialogTitle>
          </DialogHeader>
          {editEvent && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <Label htmlFor="event-title">Título</Label>
                <Input
                  id="event-title"
                  value={editEvent.titulo || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, titulo: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="event-desc">Descripción</Label>
                <Textarea
                  id="event-desc"
                  value={editEvent.descripcion || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, descripcion: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="event-lugar">Lugar</Label>
                <Input
                  id="event-lugar"
                  value={editEvent.lugar || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, lugar: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                  placeholder="Ej: Sede del Grupo"
                />
              </div>
              <div>
                <Label htmlFor="event-start">Fecha inicio</Label>
                <Input
                  id="event-start"
                  type="date"
                  value={(editEvent.fecha_inicio || "").slice(0, 10)}
                  onChange={(e) => setEditEvent({ ...editEvent, fecha_inicio: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="event-end">Fecha fin</Label>
                <Input
                  id="event-end"
                  type="date"
                  value={(editEvent.fecha_fin || "").slice(0, 10)}
                  onChange={(e) => setEditEvent({ ...editEvent, fecha_fin: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setEditEvent(null)} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={saveEvent} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              {saving ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Page Dialog */}
      <Dialog open={!!editPage} onOpenChange={(open) => !open && !saving && setEditPage(null)}>
        <DialogContent className="max-w-xs sm:max-w-xl w-11/12 max-h-screen overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editPage?.id ? "Editar Página" : "Nueva Página"}</DialogTitle>
          </DialogHeader>
          {editPage && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <Label htmlFor="page-slug">Slug</Label>
                <Input
                  id="page-slug"
                  value={editPage.slug || ""}
                  onChange={(e) => setEditPage({ ...editPage, slug: e.target.value })}
                  className="mt-1"
                  disabled={saving || !!editPage.id}
                />
              </div>
              <div>
                <Label htmlFor="page-title">Título</Label>
                <Input
                  id="page-title"
                  value={editPage.title || ""}
                  onChange={(e) => setEditPage({ ...editPage, title: e.target.value })}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="page-content">Contenido</Label>
                <Textarea
                  id="page-content"
                  rows={4}
                  value={editPage.content || ""}
                  onChange={(e) => setEditPage({ ...editPage, content: e.target.value })}
                  className="mt-1 text-xs sm:text-sm"
                  disabled={saving}
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setEditPage(null)} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              Cancelar
            </Button>
            <Button onClick={savePage} disabled={saving} className="text-xs sm:text-sm w-full sm:w-auto">
              {saving ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Chat Viewer Dialog */}
      <Dialog open={!!adminChatConvId} onOpenChange={(open) => { if (!open) { setAdminChatConvId(null); setAdminChatMessages([]); setAdminChatParticipants([]); } }}>
        <DialogContent className="max-w-xs sm:max-w-lg md:max-w-2xl w-11/12 max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessagesSquare className="w-4 h-4" />
              Conversación completa
            </DialogTitle>
            {adminChatParticipants.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Participantes: {adminChatParticipants.map((p) => p.name).join(" ↔ ")}
              </p>
            )}
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-auto space-y-2 py-2 px-1">
            {loadingAdminChat ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-sm text-muted-foreground">Cargando mensajes…</p>
              </div>
            ) : adminChatMessages.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-sm text-muted-foreground">No hay mensajes en esta conversación.</p>
              </div>
            ) : (
              adminChatMessages.map((msg, idx) => {
                const senderName = resolveUserName(msg.sender_id);
                const prevMsg = idx > 0 ? adminChatMessages[idx - 1] : null;
                const showDateSep = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                return (
                  <div key={msg.id}>
                    {showDateSep && (
                      <div className="flex justify-center py-2">
                        <span className="rounded-full border border-border/70 bg-muted/80 px-3 py-1 text-[11px] font-medium text-muted-foreground">
                          {new Date(msg.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" })}
                        </span>
                      </div>
                    )}
                    <div className="rounded-lg border border-border/50 bg-background/80 p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-primary">{senderName}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(msg.created_at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAdminChatConvId(null); setAdminChatMessages([]); setAdminChatParticipants([]); }} className="text-xs sm:text-sm w-full sm:w-auto">
              <ArrowLeft className="w-3 h-3 mr-1" />
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}



