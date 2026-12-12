import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { verifyEmailToken } from "@/lib/email-verification";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, Loader2, Mail } from "lucide-react";

const VerificarEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const startedToken = useRef<string | null>(null);

  const verifyEmail = async (token: string) => {
    try {

      const result = await verifyEmailToken(token);

      console.log("Resultado:", result);

      if (result.success) {
        setStatus("success");
        setMessage(
          result.message ||
            (result.nextStatus === "pendiente_aprobacion"
              ? "Email verificado. Tu cuenta quedó pendiente de aprobación por administración."
              : "Email verificado correctamente"),
        );
        
        toast({
          title: "Email verificado",
          description:
            result.nextStatus === "pendiente_aprobacion"
              ? "Tu cuenta quedó pendiente de aprobación por administración."
              : "Tu cuenta ha sido verificada exitosamente. Ahora podés acceder a todas las funcionalidades!",
        });

        // Redirigir a Comuni 7 después de 3 segundos
        setTimeout(() => {
          navigate(result.nextStatus === "activo" ? "/mi-perfil?auth=login" : "/interno/auth", { replace: true });
        }, 3000);
      } else {
        setStatus("error");
        setMessage(result.message || "No se pudo verificar el email");
      }
    } catch (error: any) {
      console.error("Error verificando:", error);
      setStatus("error");
      setMessage(error.message || "No se pudo verificar el email");
      
      toast({
        title: "Error de verificación",
        description: error.message || "No se pudo verificar el email",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    const token = searchParams.get("token");
    
    if (!token) {
      setStatus("error");
      setMessage("Token de verificación no encontrado");
      return;
    }

    if (startedToken.current === token) return;
    startedToken.current = token;
    window.history.replaceState({}, "", window.location.pathname);
    verifyEmail(token);
  }, [searchParams]);

  return (
    <main className="ng-public-community ng-verification-page">
      <div className="ng-verification-index" aria-hidden="true"><span>07</span><i /></div>
      <section className={`ng-verification-sheet state-${status}`} aria-labelledby="verification-title" aria-live="polite">
        <div className="ng-verification-status">
          {status === "loading" && <Loader2 aria-hidden="true" />}
          {status === "success" && <CheckCircle2 aria-hidden="true" />}
          {status === "error" && <XCircle aria-hidden="true" />}
          <span>{status === "loading" ? "Comprobando identidad" : status === "success" ? "Confirmación completa" : "Atención requerida"}</span>
        </div>
        <h1 id="verification-title">
          {status === "loading" && "Verificando email..."}
          {status === "success" && "¡Email verificado!"}
          {status === "error" && "Error de verificación"}
        </h1>
        <p className="ng-verification-message">{message}</p>
        <div className="ng-verification-progress" aria-hidden="true"><span className={status} /></div>
        <div className="ng-verification-actions">
          {status === "success" && <Button onClick={() => navigate("/mi-perfil?auth=login")}>Ir a mi perfil</Button>}
          {status === "error" && <>
            <Button onClick={() => navigate("/mi-perfil?auth=login")}>Ir a mi perfil</Button>
            <Button variant="outline" onClick={() => navigate("/?auth=login")}><Mail aria-hidden="true" />Volver a inicio de sesión</Button>
          </>}
        </div>
        <p className="ng-verification-help">¿Necesitas ayuda? <a href="/contacto">Contáctanos</a></p>
      </section>
    </main>
  );
};

export default VerificarEmail;

