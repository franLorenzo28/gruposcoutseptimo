import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock3, Copy, LockKeyhole, Pencil, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicProfileCard, { type PublicIdentity } from "@/components/profile/PublicProfileCard";
import { apiFetch, BackendError } from "@/lib/backend";
import { cancelRequest, followUser, getFollowRelation, unfollowUser, type FollowStatus } from "@/lib/follows";
import { useSupabaseUser } from "@/providers/AppProviders";

export default function PerfilPublic() {
  const { id } = useParams();
  const { user } = useSupabaseUser();
  const [profile, setProfile] = useState<PublicIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [followStatus, setFollowStatus] = useState<FollowStatus | null>(null);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    if (!id) { setLoading(false); setError("Este perfil no está disponible."); return; }
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    apiFetch<PublicIdentity>(`/v1/public/profiles/${encodeURIComponent(id)}`, { auth: "none" })
      .then((data) => { if (active) setProfile(data); })
      .catch((cause) => { if (active) { setProfile(null); setNotFound(cause instanceof BackendError && cause.status === 404); setError(cause instanceof Error ? cause.message : "No se pudo cargar el perfil."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, retryKey]);

  useEffect(() => {
    if (!profile || !user || user.internal_access !== true || user.id === profile.user_id) return;
    let active = true;
    void getFollowRelation(profile.user_id).then((result) => {
      if (active && !result.error) setFollowStatus((result.data?.status as FollowStatus | undefined) ?? null);
    });
    return () => { active = false; };
  }, [profile?.user_id, user?.id, user?.internal_access]);

  const toggleFollow = async () => {
    if (!profile || followBusy) return;
    setFollowBusy(true);
    setError("");
    try {
      if (followStatus === "accepted" || followStatus === "pending") {
        const result = followStatus === "pending" ? await cancelRequest(profile.user_id) : await unfollowUser(profile.user_id);
        if (result.error) throw result.error;
        setFollowStatus(null);
      } else {
        const result = await followUser(profile.user_id);
        if (result.error) throw result.error;
        const relation = await getFollowRelation(profile.user_id);
        setFollowStatus((relation.data?.status as FollowStatus | undefined) ?? result.followStatus ?? "pending");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar el seguimiento.");
    } finally { setFollowBusy(false); }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { setError("No se pudo copiar el enlace. Copialo desde la barra del navegador."); }
  };

  return (
    <main className="ng-public-community ng-profile-page">
      <header className="ng-profile-masthead">
        <Link to="/" className="ng-profile-back"><ArrowLeft aria-hidden="true" />Volver al inicio</Link>
        <div className="ng-profile-section-label"><Sparkles aria-hidden="true" /> Comunidad del Séptimo</div>
        <div className="ng-profile-heading">
          <p className="ng-profile-index">Archivo de comunidad <span>·</span> Perfil público</p>
          <h1>Personas que <em>hacen camino</em></h1>
          <p>Una forma sencilla de conocernos y compartir lo que nos une.</p>
        </div>
      </header>

      {loading ? (
        <p className="ng-profile-loading" role="status">Cargando perfil...</p>
      ) : profile ? (
        <section className="ng-profile-view" aria-label="Perfil de la comunidad">
          <div className="ng-profile-context">
            <span className="ng-profile-context-number">07</span>
            <p>COMUNIDAD<br />EN MOVIMIENTO</p>
            <span className="ng-profile-context-rule" />
            <p className="ng-profile-context-note">Un espacio para compartir la historia y el camino de cada integrante.</p>
          </div>
          <div className="ng-profile-content">
            <PublicProfileCard profile={profile} className="ng-public-profile-card" />
            <div className="ng-profile-actions">
              {user?.id === profile.user_id && <Button asChild variant="outline"><Link to="/mi-perfil"><Pencil aria-hidden="true" />Editar mi perfil</Link></Button>}
              {user?.internal_access === true && user.id !== profile.user_id && <Button type="button" disabled={followBusy} onClick={() => void toggleFollow()}><span>{followStatus === "accepted" ? <Check aria-hidden="true" /> : followStatus === "pending" ? <Clock3 aria-hidden="true" /> : <UserPlus aria-hidden="true" />}</span>{followBusy ? "Actualizando..." : followStatus === "accepted" ? "Siguiendo · dejar de seguir" : followStatus === "pending" ? "Solicitud pendiente · cancelar" : "Seguir"}</Button>}
              <Button type="button" variant="outline" onClick={() => void copyLink()}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Enlace copiado" : "Compartir enlace"}</Button>
            </div>
            {error && <p role="alert" className="ng-profile-error">{error}</p>}
          </div>
        </section>
      ) : (
        <section className="ng-profile-unavailable" aria-labelledby="profile-error-title">
          <span><LockKeyhole aria-hidden="true" /></span>
          <div>
            <p className="ng-kicker">Perfil de la comunidad</p>
            <h2 id="profile-error-title">{notFound ? "Perfil no disponible" : "No se pudo cargar el perfil"}</h2>
            <p>{notFound ? "Puede que su titular haya elegido mantenerlo privado o que el enlace ya no exista." : error || "Intentá nuevamente en unos instantes."}</p>
            <div className="ng-profile-actions"><Button asChild variant="outline"><Link to="/">Volver al inicio</Link></Button><Button type="button" variant="ghost" onClick={() => setRetryKey((current) => current + 1)}>Reintentar</Button></div>
          </div>
        </section>
      )}
    </main>
  );
}
