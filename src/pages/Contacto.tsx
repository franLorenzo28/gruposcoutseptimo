import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Phone, MapPin, Clock, Loader2, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import emailjs from "@emailjs/browser";
import { supabase } from "@/integrations/supabase/client";

import { Link, useSearchParams } from "react-router-dom";
import { validateContact, type ContactFields } from "@/lib/contact-validation";

const Contacto = () => {
  const { toast } = useToast();
  const [params] = useSearchParams();
  const [unit, setUnit] = useState(params.get("unidad") ?? "");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ContactFields, string>>>({});
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Validar y sanear datos antes de enviar
    const { valid, errors, fieldErrors: validationErrors, sanitized } = validateContact(formData);
    setFieldErrors(validationErrors);
    setFeedback(null);
    if (!valid) {
      document.getElementById(`contact-${Object.keys(validationErrors)[0]}`)?.focus();
      toast({
        title: "Error en el formulario",
        description: errors.length > 1 ? errors.join(" • ") : errors[0],
        variant: "destructive",
      });
      return;
    }

    setSending(true);
    try {
      let avatarHtml = "";
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile } = await supabase.from("profiles").select("avatar_url").eq("user_id", session.user.id).single();
          if (profile?.avatar_url) {
             let url = profile.avatar_url;
             if (!url.startsWith("http")) {
               const { data: pubData } = supabase.storage.from("avatars").getPublicUrl(url);
               url = pubData.publicUrl;
             }
             avatarHtml = `<img src="${url}" alt="Foto de perfil" width="80" height="80" style="border-radius: 50%; object-fit: cover; border: 2px solid #2c3e50; display: block;" />`;
          }
        }
      } catch (e) {
        console.error("No se pudo obtener el avatar", e);
      }

      await emailjs.send(
        "service_wiq2pwk",
        "template_ofrt3il",
        {
          name: sanitized.name,
          email: sanitized.email,
          phone: sanitized.phone,
          message: unit ? `Consulta por ${unit}\n\n${sanitized.message}` : sanitized.message,
          reply_to: sanitized.email,
          from_name: sanitized.name,
          avatar_html: avatarHtml,
        },
        "xJn0Mb0ukQ_M5UYIc"
      );

      // Show success message
      toast({
        title: "¡Mensaje enviado!",
        description: "Nos pondremos en contacto contigo pronto.",
      });
      setFeedback({ kind: "success", message: "¡Mensaje enviado! Nos pondremos en contacto contigo pronto. Si necesitas hablar antes, también puedes llamarnos." });
      // Reset form
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      console.error("EmailJS error:", err);
      setFeedback({ kind: "error", message: "No pudimos enviar tu mensaje. Tus datos siguen aquí: puedes reintentar o escribirnos a scoutsseptimo7@gmail.com." });
      toast({
        title: "Error al enviar",
        description: "No se pudo enviar el mensaje. Intenta de nuevo o escríbenos por correo.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const units = ["Manada", "Tropa", "Pioneros", "Rovers", "Educadores", "Comité"];
  return (
    <main className="ng-public-community ng-contact-page">
      <header className="ng-contact-masthead">
        <p className="ng-kicker">Contacto <span aria-hidden="true">/</span> Montevideo</p>
        <div className="ng-contact-title-row">
          <h1>Tu próxima aventura empieza acá.</h1>
          <p>¿Quieres sumarte al Séptimo? Cuéntanos tu edad y qué te gustaría saber. No necesitas una cuenta para contactarnos.</p>
        </div>
      </header>

      <div className="ng-contact-layout">
        <aside className="ng-contact-desk" aria-labelledby="contact-info">
          <p className="ng-contact-desk-label">La mesa de bienvenida</p>
          <h2 id="contact-info">Nos encontramos los sábados</h2>
          <dl className="ng-contact-details">
            <div><dt><Clock aria-hidden="true" /> Horario</dt><dd><strong>15:00 a 18:00</strong><span>Consulta antes de venir por primera vez.</span></dd></div>
            <div><dt><MapPin aria-hidden="true" /> Lugar</dt><dd>Volteadores 1753, Montevideo<span>Entre Av. Italia y Almirón</span></dd></div>
          </dl>
          <div className="ng-contact-shortcuts">
            <Button asChild><a href="tel:+59898138668"><Phone aria-hidden="true" />Llamar al grupo</a></Button>
            <Button asChild variant="outline"><a href="https://www.google.com/maps/search/?api=1&query=Volteadores+1753+Montevideo" target="_blank" rel="noopener noreferrer">Cómo llegar<span className="sr-only"> (abre otra pestaña)</span></a></Button>
          </div>
          <a className="ng-contact-email" href="mailto:scoutsseptimo7@gmail.com"><Mail aria-hidden="true" />scoutsseptimo7@gmail.com</a>

          <div className="ng-contact-steps">
            <h3>Cómo sumarte</h3>
            <ol>
              <li>Escríbenos o llama para conocer el grupo y consultar por la unidad correspondiente a tu edad.</li>
              <li>Coordina con el equipo una primera visita y pregunta qué necesitas llevar.</li>
              <li>El equipo te orientará sobre los siguientes pasos para participar.</li>
            </ol>
            <p><strong>Edades orientativas:</strong> Manada 7 a 10, Tropa 11 a 14, Pioneros 15 a 17 y Rovers 18 a 21 años. Si no sabes qué unidad corresponde, te orientamos.</p>
            <Link to="/#unidades">Conocer las unidades y edades <ArrowRight aria-hidden="true" /></Link>
          </div>
        </aside>

        <section id="formulario" tabIndex={-1} className="ng-contact-form-panel" aria-labelledby="contact-form-title">
          <div className="ng-contact-form-heading">
            <span>Escribinos</span>
            <h2 id="contact-form-title">Envíanos un mensaje</h2>
            <p>Los campos marcados con * son obligatorios.</p>
          </div>
          <form noValidate onSubmit={handleSubmit} aria-busy={sending} className="ng-contact-form">
            {([{ key: "name", label: "Nombre", type: "text", autoComplete: "name", placeholder: "Tu nombre" }, { key: "email", label: "Correo electrónico", type: "email", autoComplete: "email", placeholder: "nombre@correo.com" }, { key: "phone", label: "Teléfono (opcional)", type: "tel", autoComplete: "tel", placeholder: "+598 99 123 456" }] as const).map(field => <div key={field.key} className="ng-form-field">
              <label htmlFor={`contact-${field.key}`}>{field.label}{field.key !== "phone" && " *"}</label>
              <Input id={`contact-${field.key}`} type={field.type} autoComplete={field.autoComplete} placeholder={field.placeholder} value={formData[field.key]} required={field.key !== "phone"} disabled={sending} aria-invalid={Boolean(fieldErrors[field.key])} aria-describedby={fieldErrors[field.key] ? `error-${field.key}` : undefined} onChange={e => setFormData({ ...formData, [field.key]: e.target.value })} />
              {fieldErrors[field.key] && <p id={`error-${field.key}`} className="ng-form-error">{fieldErrors[field.key]}</p>}
            </div>)}
            <div className="ng-form-field">
              <label htmlFor="contact-unit">Unidad que te interesa (opcional)</label>
              <select id="contact-unit" value={units.includes(unit) ? unit : ""} onChange={e => setUnit(e.target.value)} disabled={sending}>
                <option value="">Todavía no lo sé / consulta general</option>
                {units.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="ng-form-field ng-form-message">
              <label htmlFor="contact-message">Mensaje *</label>
              <Textarea id="contact-message" rows={5} placeholder="Cuéntanos cómo podemos ayudarte…" required disabled={sending} value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })} aria-invalid={Boolean(fieldErrors.message)} aria-describedby={fieldErrors.message ? "error-message" : undefined} />
              {fieldErrors.message && <p id="error-message" className="ng-form-error">{fieldErrors.message}</p>}
            </div>
            <Button type="submit" disabled={sending} className="ng-contact-submit">{sending ? <><Loader2 className="animate-spin" aria-hidden="true" />Enviando…</> : "Enviar mensaje"}</Button>
            {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`ng-contact-feedback ${feedback.kind === "error" ? "is-error" : "is-success"}`}>
              {feedback.message}
              {feedback.kind === "error" && <a href="mailto:scoutsseptimo7@gmail.com">Abrir correo</a>}
            </p>}
          </form>
        </section>
      </div>
    </main>
  );
};
export default Contacto;
