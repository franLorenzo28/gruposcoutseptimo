import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Camera, Check, Copy, ImageOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import PublicProfileCard, { type PublicIdentity } from "@/components/profile/PublicProfileCard";
import { apiFetch, BackendError } from "@/lib/backend";
import { supabase } from "@/integrations/supabase/client";
import { useSupabaseUser } from "@/providers/AppProviders";

type EditableProfile = PublicIdentity & {
  is_public: boolean;
  internal_access: boolean;
};

type Feedback = { kind: "success" | "error"; text: string } | null;
const avatarTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const avatarLimit = 5 * 1024 * 1024;

async function uploadAvatar(file: File): Promise<string> {
  const signed = await apiFetch<{ path: string; signedUrl: string }>("/v1/media/uploads/sign", {
    method: "POST",
    body: JSON.stringify({
      bucket: "avatars",
      file_name: file.name.slice(0, 180),
      content_type: file.type,
      size: file.size,
    }),
  });
  const response = await fetch(signed.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error("No se pudo subir la foto. Intentá nuevamente.");
  return supabase.storage.from("avatars").getPublicUrl(signed.path).data.publicUrl;
}

export default function MiPerfilPublico() {
  const { user, isUserLoading, refreshUser } = useSupabaseUser();
  const [draft, setDraft] = useState<EditableProfile | null>(null);
  const [saved, setSaved] = useState<EditableProfile | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [copied, setCopied] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) { setDraft(null); setSaved(null); return; }
    let active = true;
    setLoadingProfile(true);
    setLoadError("");
    apiFetch<EditableProfile>("/v1/me/profile")
      .then((profile) => {
        if (active) { setDraft(profile); setSaved(profile); setAvatarFile(null); setFeedback(null); }
      })
      .catch((error) => {
        if (active) setLoadError(error instanceof Error ? error.message : "No se pudo cargar el perfil.");
      })
      .finally(() => { if (active) setLoadingProfile(false); });
    return () => { active = false; };
  }, [user?.id, retryKey]);

  useEffect(() => {
    if (!avatarFile) { setAvatarPreview(null); return; }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const changed = Boolean(draft && saved && (avatarFile ||
    draft.nombre_completo !== saved.nombre_completo ||
    draft.username !== saved.username ||
    draft.descripcion_personal !== saved.descripcion_personal ||
    draft.avatar_url !== saved.avatar_url ||
    draft.is_public !== saved.is_public));
  const profileUrl = saved ? `${window.location.origin}/perfil-public/${saved.user_id}` : "";

  const selectAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!avatarTypes.has(file.type) || file.size > avatarLimit) {
      setFeedback({ kind: "error", text: "Elegí una imagen JPG, PNG o WebP de hasta 5 MB." });
      return;
    }
    setAvatarFile(file);
    setFeedback(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft || !saved || !changed) return;
    setBusy(true);
    setFeedback(null);
    try {
      const nextAvatar = avatarFile ? await uploadAvatar(avatarFile) : draft.avatar_url;
      const changes: Record<string, string | boolean | null> = {};
      if (draft.nombre_completo !== saved.nombre_completo) changes.nombre_completo = draft.nombre_completo.trim();
      if (draft.username !== saved.username) changes.username = draft.username?.trim() || "";
      if (draft.descripcion_personal !== saved.descripcion_personal) changes.descripcion_personal = draft.descripcion_personal?.trim() || null;
      if (nextAvatar !== saved.avatar_url) changes.avatar_url = nextAvatar;
      if (draft.is_public !== saved.is_public) changes.is_public = draft.is_public;
      const updated = await apiFetch<EditableProfile>("/v1/me/profile", {
        method: "PATCH", body: JSON.stringify(changes),
      });
      setDraft(updated);
      setSaved(updated);
      setAvatarFile(null);
      setFeedback({ kind: "success", text: "Los cambios de tu perfil quedaron guardados." });
      void refreshUser().catch(() => undefined);
    } catch (error) {
      const text = error instanceof BackendError && error.code === "USERNAME_TAKEN"
        ? "Ese nombre de usuario ya está en uso. Elegí otro."
        : error instanceof Error ? error.message : "No se pudo guardar el perfil.";
      setFeedback({ kind: "error", text });
    } finally { setBusy(false); }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { setFeedback({ kind: "error", text: "No se pudo copiar el enlace. Podés abrirlo y copiarlo desde el navegador." }); }
  };

  return (
    <main className="ng-public-community ng-my-profile-page">
      <header className="ng-my-profile-masthead">
        <Link to="/" className="ng-profile-back"><ArrowLeft aria-hidden="true" />Volver al inicio</Link>
        <div className="ng-my-profile-heading">
          <p className="ng-kicker"><Sparkles aria-hidden="true" /> Tu espacio en el Séptimo</p>
          <h1>Un perfil con <em>tu historia.</em></h1>
          <p>Presentate a la comunidad y elegí qué querés compartir. El acceso a la plataforma interna lo habilita el administrador.</p>
        </div>
        <span className="ng-my-profile-seal" aria-hidden="true">07<br /><small>COMUNIDAD</small></span>
      </header>

      {!user && isUserLoading ? <p className="ng-profile-loading" role="status">Cargando cuenta...</p> : !user ? (
        <section className="ng-profile-gate">
          <LockKeyhole aria-hidden="true" />
          <div><p className="ng-kicker">Tu espacio personal</p><h2>Tu perfil te espera</h2><p>Ingresá o creá una cuenta para completar tu perfil público.</p></div>
          <Button asChild><Link to="/mi-perfil?auth=login">Ingresar</Link></Button>
        </section>
      ) : loadingProfile ? <p className="ng-profile-loading" role="status">Cargando perfil...</p> : !draft || !saved ? (
        <section className="ng-profile-gate">
          <LockKeyhole aria-hidden="true" />
          <div><p className="ng-kicker">Tu espacio personal</p><h2>No se pudo cargar el perfil</h2><p role="alert">{loadError || "No se pudo cargar el perfil."}</p></div>
          <Button type="button" variant="outline" onClick={() => setRetryKey((current) => current + 1)}>Reintentar</Button>
        </section>
      ) : (
        <div className="ng-my-profile-layout">
          <aside className="ng-my-profile-preview">
            <div className="ng-preview-heading"><p>Vista previa</p><span>01 / PERFIL</span></div>
            <p className="ng-preview-caption">Así se verá tu presentación cuando guardes los cambios.</p>
            <PublicProfileCard profile={draft} avatarPreview={avatarPreview} className="ng-public-profile-card" />
            <section className="ng-access-status">
              <ShieldCheck aria-hidden="true" />
              <div><p>{saved.internal_access ? "Acceso interno habilitado" : "Cuenta pública"}</p><span>{saved.internal_access ? "Podés entrar a la plataforma interna." : "El administrador habilita el acceso interno."}</span></div>
              {saved.internal_access && <Button asChild variant="outline"><Link to="/interno/dashboard">Ir a la plataforma</Link></Button>}
            </section>
            {saved.is_public && <section className="ng-public-link">
              <p>Tu enlace público</p><a href={profileUrl}>{profileUrl}</a>
              <div><Button type="button" variant="outline" size="sm" onClick={() => void copyLink()}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Copiado" : "Copiar"}</Button><Button asChild variant="ghost" size="sm"><Link to={`/perfil-public/${saved.user_id}`}><ArrowUpRight aria-hidden="true" />Ver perfil</Link></Button></div>
            </section>}
          </aside>

          <form onSubmit={save} className="ng-my-profile-form">
            <section className="ng-editor-section" aria-labelledby="profile-presentation-title">
              <header><span>01</span><div><h2 id="profile-presentation-title">Tu presentación</h2><p>La información que verá la gente cuando compartas tu perfil.</p></div></header>
              <div className="ng-avatar-editor">
                <div className="ng-avatar-preview">
                  {avatarPreview || draft.avatar_url ? <img src={avatarPreview || draft.avatar_url || ""} alt="Vista previa de tu foto" /> : <Camera aria-hidden="true" />}
                </div>
                <div><p>Foto de perfil</p><span>JPG, PNG o WebP · máximo 5 MB.</span>
                  <div className="ng-editor-actions">
                    <input ref={avatarInput} id="public-avatar" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={selectAvatar} />
                    <Button type="button" variant="outline" size="sm" onClick={() => avatarInput.current?.click()}>Elegir foto</Button>
                    {(avatarPreview || draft.avatar_url) && <Button type="button" variant="ghost" size="sm" onClick={() => { setAvatarFile(null); setDraft({ ...draft, avatar_url: null }); }}><ImageOff aria-hidden="true" />Quitar</Button>}
                  </div>
                </div>
              </div>
              <div className="ng-editor-fields">
                <div><Label htmlFor="public-profile-name">Nombre completo</Label><Input id="public-profile-name" required minLength={2} maxLength={160} autoComplete="name" value={draft.nombre_completo || ""} onChange={(event) => setDraft({ ...draft, nombre_completo: event.target.value })} /></div>
                <div><Label htmlFor="public-profile-username">Nombre de usuario (opcional)</Label><div className="ng-username-field"><span aria-hidden="true">@</span><Input id="public-profile-username" required={Boolean(saved.username)} minLength={3} maxLength={32} pattern={draft.username === saved.username ? undefined : "[A-Za-z0-9_]+"} value={draft.username || ""} onChange={(event) => setDraft({ ...draft, username: event.target.value })} /></div><p>Entre 3 y 32 caracteres: letras, números y guion bajo.</p></div>
                <div className="ng-bio-field"><div><Label htmlFor="public-profile-bio">Sobre mí</Label><span>{draft.descripcion_personal?.length || 0}/500</span></div><Textarea id="public-profile-bio" maxLength={500} rows={5} value={draft.descripcion_personal || ""} onChange={(event) => setDraft({ ...draft, descripcion_personal: event.target.value })} placeholder="Unas palabras sobre vos, tus intereses o lo que te gusta compartir..." /></div>
              </div>
            </section>

            <section className="ng-editor-section" aria-labelledby="profile-privacy-title">
              <header><span>02</span><div><h2 id="profile-privacy-title">Tu privacidad</h2><p>Vos decidís si otras personas pueden abrir tu enlace.</p></div></header>
              <div className="ng-profile-visibility"><div><Label htmlFor="public-profile-visible">Perfil visible</Label><p>Si lo desactivás, el enlace dejará de mostrar tu perfil. Tu cuenta seguirá activa.</p></div><Switch id="public-profile-visible" checked={draft.is_public} onCheckedChange={(checked) => setDraft({ ...draft, is_public: checked })} /></div>
              <div className="ng-email-privacy"><Mail aria-hidden="true" /><p>El enlace muestra solo tu nombre, usuario, foto y presentación. Tu correo{user.email ? ` (${user.email})` : ""} no se muestra allí.</p></div>
            </section>

            <div className="ng-save-row">
              <Button type="submit" disabled={!changed || busy}>{busy ? "Guardando..." : "Guardar cambios"}</Button>
              {changed && <span>Tenés cambios sin guardar</span>}
            </div>
            {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`ng-profile-feedback ${feedback.kind === "error" ? "is-error" : "is-success"}`}>{feedback.text}</p>}
          </form>
        </div>
      )}
    </main>
  );
}
