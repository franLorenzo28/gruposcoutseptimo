import { useEffect, useLayoutEffect, useMemo, useState, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { sendDM } from "@/lib/dms";
import { useToast } from "@/hooks/use-toast";
import { Smile } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import EmailVerificationGuard from "@/components/EmailVerificationGuard";
import UserAvatar from "@/components/UserAvatar";
import { useMemberAuth } from "@/context/MemberAuthContext";
import {
  getEducatorRamaKeys,
  getRamaContactUserIds,
} from "@/lib/rama-contacts";
import { useConversationMessages } from "@/hooks/useConversationMessages";
import { useConversations } from "@/hooks/useQueryData";

interface ProfileLite {
  user_id: string;
  nombre_completo: string | null;
  username?: string | null;
  avatar_url?: string | null;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

interface MessageWithSender extends Message {
  sender_username?: string | null;
  sender_name?: string | null;
}

type MessageTimelineItem =
  | {
      type: "separator";
      key: string;
      label: string;
    }
  | {
      type: "message";
      key: string;
      message: MessageWithSender;
    };

// Emojis comunes scouts
const EMOJIS = [
  "😊",
  "😂",
  "❤️",
  "👍",
  "🙏",
  "🎉",
  "🔥",
  "⭐",
  "👏",
  "🙌",
  "💪",
  "✨",
  "🌟",
  "🏕️",
  "⛺",
  "🎒",
  "🔦",
  "🧭",
  "🪵",
  "🔥",
];

export default function Mensajes() {
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("userId");
  const [directory, setDirectory] = useState<ProfileLite[]>([]);
  const [mutualFollows, setMutualFollows] = useState<Set<string>>(new Set());
  const [ramaContactIds, setRamaContactIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<ProfileLite | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const history = useConversationMessages(conversationId);
  const directoryById = useMemo(() => new Map(directory.map(user => [user.user_id, user])), [directory]);
  const messages = useMemo<MessageWithSender[]>(() => history.messages.map(message => ({
    ...message, sender_username: directoryById.get(message.sender_id)?.username,
    sender_name: directoryById.get(message.sender_id)?.nombre_completo,
  })), [history.messages, directoryById]);
  const conversationRequest = useRef(0);
  const scrollBeforePrepend = useRef<{ height: number; top: number } | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const notifiedMessageIdsRef = useRef<Set<string>>(new Set());
  const initializedConversationRef = useRef<string | null>(null);
  const autoOpenedTargetRef = useRef<string | null>(null);
  const { toast } = useToast();
  const { session: memberSession } = useMemberAuth();
  const { data: conversations = [] } = useConversations(currentUserId || null);

  const enrichedConversations = useMemo(() => {
    return conversations.map((conv) => {
      const other = directoryById.get(conv.other_user_id);
      return {
        ...conv,
        otherName: other?.nombre_completo || other?.username || "Scout",
        otherUsername: other?.username || null,
        otherAvatar: other?.avatar_url || null,
      };
    });
  }, [conversations, directoryById]);

  const backToMainMenu = useCallback(() => {
    setConversationId(null);
    ++conversationRequest.current;
    setNewMessage("");
    scrollBeforePrepend.current = null;
    setSelectedUser(null);
  }, []);

  const formatMessageDateTime = useCallback((dateIso: string) => {
    return new Intl.DateTimeFormat("es-UY", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateIso));
  }, []);

  const formatMessageDayLabel = useCallback((dateIso: string) => {
    const messageDate = new Date(dateIso);
    if (Number.isNaN(messageDate.getTime())) return "Fecha desconocida";

    const calendarKey = (date: Date) =>
      `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

    const today = new Date();
    if (calendarKey(messageDate) === calendarKey(today)) return "Hoy";

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (calendarKey(messageDate) === calendarKey(yesterday)) return "Ayer";

    return new Intl.DateTimeFormat("es-UY", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(messageDate);
  }, []);

  const notifyIncomingMessage = useCallback(
    (msg: MessageWithSender) => {
      if (msg.sender_id === currentUserId) return;
      if (notifiedMessageIdsRef.current.has(msg.id)) return;
      notifiedMessageIdsRef.current.add(msg.id);
      const from = msg.sender_username
        ? `@${msg.sender_username}`
        : msg.sender_name || "Scout";
      toast({
        title: "Nuevo mensaje",
        description: `${from} • ${formatMessageDateTime(msg.created_at)}`,
      });
    },
    [currentUserId, formatMessageDateTime, toast],
  );

  const lastMessageAt = useMemo(
    () => (messages.length > 0 ? messages[messages.length - 1]!.created_at : null),
    [messages],
  );

  const messageTimeline = useMemo<MessageTimelineItem[]>(() => {
    const timeline: MessageTimelineItem[] = [];
    let currentDayKey = "";

    const dayKeyFromIso = (dateIso: string) => {
      const date = new Date(dateIso);
      if (Number.isNaN(date.getTime())) return "invalid-date";
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };

    for (const message of messages) {
      const dayKey = dayKeyFromIso(message.created_at);
      if (dayKey !== currentDayKey) {
        currentDayKey = dayKey;
        timeline.push({
          type: "separator",
          key: `separator-${dayKey}`,
          label: formatMessageDayLabel(message.created_at),
        });
      }

      timeline.push({
        type: "message",
        key: message.id,
        message,
      });
    }

    return timeline;
  }, [messages, formatMessageDayLabel]);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      if (currentUser) {
        setCurrentUserId(currentUser.id);
        const [{ data: iFollow }, { data: followsMe }] = await Promise.all([
          supabase.from("follows").select("followed_id").eq("follower_id", currentUser.id).eq("status", "accepted"),
          supabase.from("follows").select("follower_id").eq("followed_id", currentUser.id).eq("status", "accepted"),
        ]);
        const iFollowSet = new Set((iFollow || []).map((f) => f.followed_id));
        const followsMeSet = new Set(
          (followsMe || []).map((f) => f.follower_id),
        );
        const mutuals = new Set<string>();
        iFollowSet.forEach((id: unknown) => {
          if (typeof id === "string" && followsMeSet.has(id)) mutuals.add(id);
        });
        setMutualFollows(mutuals);
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, nombre_completo, username, avatar_url, is_public, edad, rama_que_educa, seisena, patrulla, equipo_pioneros, comunidad_rovers");
      if (error) {
        console.error(error);
      } else {
        setDirectory(
          (data as any[]).map((r) => ({
            user_id: String(r.user_id),
            nombre_completo: r.nombre_completo ?? null,
            username: r.username ?? null,
            avatar_url: r.avatar_url ?? null,
          })),
        );

        if (memberSession?.accessType === "educador" && memberSession.allowedRamas.length > 0) {
          const allowedRamaKeys = getEducatorRamaKeys(memberSession.allowedRamas);
          const ramaIds = getRamaContactUserIds(
            (data as any[]).map((r) => ({
              user_id: String(r.user_id),
              edad: r.edad ?? undefined,
              rama_que_educa: r.rama_que_educa ?? undefined,
              seisena: r.seisena ?? undefined,
              patrulla: r.patrulla ?? undefined,
              equipo_pioneros: r.equipo_pioneros ?? undefined,
              comunidad_rovers: r.comunidad_rovers ?? undefined,
            })),
            currentUser?.id ?? "",
            allowedRamaKeys,
          );
          setRamaContactIds(ramaIds);
        }
      }
    })();
  }, [memberSession]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Beneficiarios: seguimiento mutuo. Educadores: mutual + contactos de su rama.
    const users = directory.filter(
      (u) =>
        u.user_id !== currentUserId &&
        (mutualFollows.has(u.user_id) || ramaContactIds.has(u.user_id)),
    );

    if (!q) return users.slice(0, 10);
    return users
      .filter((u) => {
        const matchesUsername = (u.username || "").toLowerCase().includes(q);
        const matchesName = (u.nombre_completo || "").toLowerCase().includes(q);
        // También buscar si escriben @username
        const matchesAt =
          q.startsWith("@") &&
          (u.username || "").toLowerCase().includes(q.slice(1));
        return matchesUsername || matchesName || matchesAt;
      })
      .slice(0, 10);
  }, [search, directory, currentUserId, mutualFollows, ramaContactIds]);

  const startConversationWithUser = useCallback(async (user: ProfileLite) => {
    const request = ++conversationRequest.current;
    setSelectedUser(user);
    setConversationId(null);
    setNewMessage("");
    scrollBeforePrepend.current = null;
    try {
      const { data, error } = await supabase.rpc(
        "create_or_get_conversation",
        { other_user_id: user.user_id },
      );
      if (error) throw error;
      if (request === conversationRequest.current) setConversationId(String(data));
    } catch (e: unknown) {
      if (request === conversationRequest.current) toast({ title: "Error", description: e instanceof Error ? e.message : "No se pudo abrir la conversación.", variant: "destructive" });
    }
  }, [toast]);

  useEffect(() => {
    if (!targetUserId || !currentUserId || directory.length === 0) return;
    if (autoOpenedTargetRef.current === targetUserId) return;

    const target = directory.find((user) => user.user_id === targetUserId);
    autoOpenedTargetRef.current = targetUserId;

    if (!target) {
      toast({
        title: "Usuario no disponible",
        description: "No se pudo abrir el chat con este usuario.",
        variant: "destructive",
      });
      return;
    }

    void startConversationWithUser(target);
  }, [currentUserId, directory, startConversationWithUser, targetUserId, toast]);

  useEffect(() => {
    if (!conversationId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        backToMainMenu();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [conversationId, backToMainMenu]);

  const newestMessage = messages[messages.length - 1];
  useEffect(() => {
    if (history.loading || !conversationId) return;
    if (initializedConversationRef.current !== conversationId) {
      initializedConversationRef.current = conversationId;
      notifiedMessageIdsRef.current = new Set(messages.map(message => message.id));
    } else if (newestMessage) {
      notifyIncomingMessage(newestMessage);
    }
  }, [conversationId, history.loading, newestMessage, messages, notifyIncomingMessage]);

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const previous = scrollBeforePrepend.current;
    if (previous) {
      container.scrollTop = previous.top + container.scrollHeight - previous.height;
      scrollBeforePrepend.current = null;
    }
  }, [messages]);

  useEffect(() => {
    if (history.loading) return;
    const container = messagesContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [conversationId, newestMessage?.id, history.loading]);

  const loadOlderMessages = async () => {
    const container = messagesContainerRef.current;
    if (container) scrollBeforePrepend.current = { height: container.scrollHeight, top: container.scrollTop };
    if (!await history.loadOlder()) scrollBeforePrepend.current = null;
  };

  const send = async () => {
    if (!conversationId || !newMessage.trim()) return;

    const tempMessage = newMessage.trim();
    const request = conversationRequest.current;
    setNewMessage(""); // Limpiar inmediatamente para mejor UX

    try {
      const inserted = await sendDM(conversationId, tempMessage);
      const sender = directoryById.get(inserted.sender_id);
      const enriched: MessageWithSender = {
        ...inserted,
        sender_username: sender?.username,
        sender_name: sender?.nombre_completo,
      };
      history.append(enriched);
    } catch (e: unknown) {
      if (request !== conversationRequest.current) return;
      setNewMessage(current => current || tempMessage);
      toast({ title: "Error", description: e instanceof Error ? e.message : "No se pudo enviar el mensaje.", variant: "destructive" });
    }
  };

  const insertEmoji = (emoji: string) => {
    setNewMessage((prev) => prev + emoji);
  };

  return (
    <EmailVerificationGuard featureName="Mensajes" verifiedToastMode="once-per-login">
      <div className="ng-internal-messages-page min-h-screen bg-gradient-to-b from-background via-background/95 to-muted/25 pb-4">
        <div className="mx-auto max-w-6xl px-3 py-2 sm:px-6 sm:py-6">
          <div className="ng-internal-messages-workspace h-[calc(100dvh-6.5rem)] max-h-[960px] overflow-hidden rounded-3xl border border-border/70 bg-card/55 shadow-xl backdrop-blur-sm sm:h-[calc(100dvh-8rem)]">
            <div className="ng-internal-messages-grid grid h-full min-h-0 lg:grid-cols-[340px_1fr]">
              <aside
                className={`ng-internal-messages-list border-r border-border/60 bg-background/75 ${
                  conversationId ? "hidden lg:flex" : "flex"
                } min-h-0 flex-col`}
              >
                <div className="border-b border-border/60 px-4 py-4 sm:px-5">
                  <h2 className="text-lg font-bold tracking-tight">Mensajes</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    DM interno: seguimiento mutuo y, para educadores, contacto directo por unidad
                  </p>
                </div>

                <div className="px-4 py-3 sm:px-5">
                  <Input
                    placeholder="Buscar por nombre o @usuario"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="flex-1 space-y-3 overflow-auto px-3 pb-3 sm:px-4">
                  {/* Conversaciones recientes */}
                  {!search && enrichedConversations.length > 0 && (
                    <div>
                      <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Recientes
                      </p>
                      <div className="space-y-0.5">
                        {enrichedConversations.slice(0, 8).map((conv) => (
                          <button
                            key={conv.id}
                            className={`group flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                              conversationId === conv.id
                                ? "border-primary/45 bg-primary/10"
                                : "border-transparent hover:border-border/70 hover:bg-muted/55"
                            }`}
                            onClick={() => {
                              const user = directory.find(
                                (u) => u.user_id === conv.other_user_id,
                              );
                              if (user) void startConversationWithUser(user);
                            }}
                          >
                            <UserAvatar
                              avatarUrl={conv.otherAvatar}
                              userName={conv.otherName}
                              size="md"
                              clickable={false}
                              className="shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {conv.otherName}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {conv.last_message_content
                                  ? conv.last_message_sender_id === currentUserId
                                    ? `Tú: ${conv.last_message_content}`
                                    : conv.last_message_content
                                  : "Sin mensajes aún"}
                              </p>
                            </div>
                            {conv.last_message_at && (
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {new Date(conv.last_message_at).toLocaleTimeString("es-UY", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Contactos */}
                  <div>
                    <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Contactos
                    </p>
                    <div className="space-y-0.5">
                    {filtered.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border/70 p-4 text-xs text-muted-foreground">
                        {mutualFollows.size === 0 && ramaContactIds.size === 0
                          ? "No tienes contactos habilitados aún. Necesitas seguimiento mutuo o permisos de educador de unidad."
                          : "No hay resultados para esa búsqueda."}
                      </div>
                    ) : (
                      filtered.map((u) => {
                        const isActive = selectedUser?.user_id === u.user_id;
                        const isRamaDirect =
                          ramaContactIds.has(u.user_id) && !mutualFollows.has(u.user_id);
                        const displayName = u.nombre_completo || u.username || "Scout";
                        return (
                          <button
                            key={u.user_id}
                            className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                              isActive
                                ? "border-primary/45 bg-primary/10"
                                : "border-transparent hover:border-border/70 hover:bg-muted/55"
                            }`}
                            onClick={() => {
                              void startConversationWithUser(u);
                            }}
                          >
                            <UserAvatar
                              avatarUrl={u.avatar_url || null}
                              userName={displayName}
                              size="md"
                              clickable={false}
                              className="shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{displayName}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {u.username ? `@${u.username}` : "sin usuario"}
                              </p>
                              {isRamaDirect && (
                                <p className="mt-1 text-[11px] font-medium text-primary">
                                  Contacto directo de unidad
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/60 p-3 text-center text-xs text-muted-foreground sm:p-4">
                  Toca un contacto para abrir el chat
                </div>
              </aside>

              <section className={`ng-internal-conversation ${!conversationId ? "hidden lg:flex" : "flex"} h-full min-h-0 flex-col overflow-hidden`}>
                <div className="flex items-center gap-3 border-b border-border/60 bg-background/65 px-3 py-3 sm:px-5">
                  {conversationId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="lg:hidden"
                      onClick={backToMainMenu}
                    >
                      Volver
                    </Button>
                  )}
                  <UserAvatar
                    avatarUrl={selectedUser?.avatar_url || null}
                    userName={selectedUser?.nombre_completo || selectedUser?.username || "Scout"}
                    size="md"
                    clickable={false}
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold sm:text-base">
                      {selectedUser
                        ? selectedUser.nombre_completo || selectedUser.username || "Scout"
                        : "Chat"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {selectedUser?.username ? `@${selectedUser.username}` : "Seleccioná una conversación"}
                      {lastMessageAt ? ` • ${formatMessageDateTime(lastMessageAt)}` : ""}
                    </p>
                  </div>
                </div>

                {!conversationId ? (
                  <div className="grid flex-1 place-items-center p-6 text-center">
                    <div>
                      <p className="text-base font-semibold">Tus mensajes</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Seleccioná un contacto.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      ref={messagesContainerRef}
                      className="ng-internal-message-feed min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.06),transparent_42%)] p-3 sm:p-5"
                    >
                      <div className="space-y-3">
                        {history.hasMore && (
                          <div className="text-center">
                            <Button variant="outline" size="sm" disabled={history.loadingOlder} onClick={() => void loadOlderMessages()}>
                              {history.loadingOlder ? "Cargando…" : "Cargar mensajes anteriores"}
                            </Button>
                          </div>
                        )}
                        {history.error && <div role="alert" className="text-sm text-destructive">
                          {history.error}
                          <Button variant="ghost" size="sm" onClick={history.hasMore ? () => void loadOlderMessages() : history.retry}>Reintentar</Button>
                        </div>}
                        {history.loading ? <p role="status" className="text-sm text-muted-foreground">Cargando mensajes…</p> : messages.length === 0 && !history.error ? (
                          <div className="rounded-2xl border border-dashed border-border/70 bg-background/65 p-6 text-center text-sm text-muted-foreground">
                            Sin mensajes aún. Enviá el primero.
                          </div>
                        ) : (
                          messageTimeline.map((timelineItem) => {
                            if (timelineItem.type === "separator") {
                              return (
                                <div key={timelineItem.key} className="flex justify-center py-1">
                                  <span className="rounded-full border border-border/70 bg-background/85 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm">
                                    {timelineItem.label}
                                  </span>
                                </div>
                              );
                            }

                            const m = timelineItem.message;
                            const isMine = m.sender_id === currentUserId;
                            return (
                              <div
                                key={timelineItem.key}
                                className={`flex items-end gap-2 ${
                                  isMine ? "justify-end" : "justify-start"
                                }`}
                              >
                                {!isMine && (
                                  <div className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                                    {(m.sender_username || m.sender_name || "S")
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>
                                )}

                                <div
                                  className={`ng-internal-message-bubble max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[72%] ${
                                    isMine
                                      ? "rounded-br-md bg-primary text-primary-foreground"
                                      : "rounded-bl-md border border-border/60 bg-background"
                                  }`}
                                >
                                  {!isMine && (
                                    <div className="mb-1 text-[11px] font-medium opacity-70">
                                      {m.sender_username
                                        ? `@${m.sender_username}`
                                        : m.sender_name || "Scout"}
                                    </div>
                                  )}

                                  {m.content.length <= 3 && /^[\p{Emoji}\u200d]+$/u.test(m.content) ? (
                                    <div className="py-1 text-5xl sm:text-6xl">{m.content}</div>
                                  ) : (
                                    <div className="whitespace-pre-wrap break-words text-sm sm:text-[15px]">
                                      {m.content}
                                    </div>
                                  )}

                                  <div className={`mt-1 text-[11px] ${isMine ? "opacity-75" : "opacity-55"}`}>
                                    {new Date(m.created_at).toLocaleTimeString("es-ES", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 border-t border-border/60 bg-background/80 p-2.5 sm:p-3">
                      <div className="flex items-center gap-2 rounded-2xl border border-border/70 bg-background p-2 sm:p-2.5">
                        <Input
                          placeholder="Escribe un mensaje..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              send();
                            }
                          }}
                          className="h-9 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0 sm:text-base"
                        />

                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full">
                              <Smile className="h-4 w-4" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[280px] sm:w-80" align="end">
                            <div className="grid grid-cols-8 gap-1 sm:grid-cols-10">
                              {EMOJIS.map((emoji, i) => (
                                <button
                                  key={i}
                                  onClick={() => insertEmoji(emoji)}
                                  className="rounded p-1 text-xl transition-colors hover:bg-muted sm:text-2xl"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>

                        <Button onClick={send} disabled={!newMessage.trim()} className="h-9 rounded-full px-4">
                          Enviar
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </EmailVerificationGuard>
  );
}


