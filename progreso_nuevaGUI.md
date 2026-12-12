# Progreso de la nueva GUI

Última actualización: 11 de diciembre de 2026  
Rama: `nueva-gui-beta` (Git no admite espacios en el nombre).  
Skill instalada globalmente: Hallmark, desde `nutlope/hallmark`; instrucciones en `C:\Users\usuario\.agents\skills\hallmark\SKILL.md`.

## Dirección acordada

- Sitio para scouts, familias y personas que quieren conocer al Grupo Scout Séptimo de Montevideo.
- Nueva identidad editorial y aventurera, responsive, con rojo, amarillo y negro como colores principales.
- Fotografías, rutas, contenido, enlaces, autenticación y lógica existentes se conservan; el trabajo renueva la presentación.
- Primera acción de la portada: coordinar una visita. Acción secundaria: conocer las unidades.
- Primera pantalla inspirada en una bitácora scout, con foto real del grupo, Fraunces y DM Sans ya disponibles en el proyecto.

## Avance de esta etapa

- [x] Crear y activar la rama `nueva-gui-beta`.
- [x] Instalar y leer Hallmark con `npx skills add nutlope/hallmark -g`.
- [x] Revisar tokens, tipografías, rutas, navegación y material real disponible.
- [x] Definir tokens y estilos base para la identidad nueva.
- [x] Rediseñar la navegación pública, el menú móvil y el pie de página sin cambiar destinos ni acciones.
- [x] Rediseñar la portada con foto del grupo, jerarquía editorial y CTA de visita/unidades.
- [x] Adaptar la sección de historia del grupo, unidades, pilares y cifras existentes a la nueva composición.
- [x] Ajustar el encabezado móvil para que idioma, tema y menú no se compriman a 320 px.
- [x] Hacer revisión visual con capturas de Playwright a 320, 390 y 1440 px. Capturas locales en `.hallmark/shots/`.
- [x] Pasar Hallmark Sloplint: 0 FAIL, 0 REFLEX y 0 WARN en 8 archivos.
- [x] Pasar `pnpm type-check`, ESLint sobre los archivos modificados y `git diff --check`.
- [ ] Completar el rediseño del resto de páginas públicas y de la plataforma interna; esta rama todavía es trabajo en progreso.

Hallmark Sloplint no pudo generar sus propias capturas porque el entorno no tiene `puppeteer-core`; para revisar el resultado se usó el Playwright ya disponible en el proyecto. No se ejecutaron tests.

### Diagnóstico de páginas públicas para la siguiente etapa

- [x] Abrir `/historia`, `/movimiento-scout`, `/unidades/tropa` y `/contacto` en escritorio.
- [ ] Completar el rediseño de esas páginas y probar sus variantes móviles.
- En `/historia`, al rediseñar el hero revisar el contraste del texto sobre la foto y conservar hitos, fechas, contadores y enlaces.
- En `/contacto`, conservar todos los campos y el envío del formulario; las capturas son una referencia visual, no un cambio a su lógica.
- La navegación y el pie nuevos son compartidos por las rutas públicas; el contenido de esas páginas aún usa sus estructuras anteriores.

## Archivos de esta etapa

- `src/styles/nueva-gui.css`: estilos de navegación, portada, secciones de inicio y pie.
- `src/styles/nueva-gui/tokens.css` y `src/styles/nueva-gui/base.css`: colores, escala, estados de foco, movimiento reducido y reglas base.
- `src/main.tsx`: importa la hoja de estilos nueva.
- `src/components/layout/NavegacionPrincipal.tsx` y `PieDePagina.tsx`: clases de presentación, conservando navegación y enlaces.
- `src/components/sections/HeroInicio.tsx` y `SobreElGrupo.tsx`: estructura de la portada, contenido y secciones existentes.
- `src/pages/inicio/Inicio.tsx`: alcance visual de la portada.
- `src/components/OptimizedImage.tsx`: recorte de imagen y pulso respetuoso de movimiento reducido.
- `.hallmark/preflight.json` y `.hallmark/log.json`: registro de fuentes, decisiones y ejecución de Hallmark.
- `.hallmark/shots/`: capturas de portada y revisión visual de las páginas públicas.

## Objetivos pendientes

### Sitio público

- [ ] Aplicar el sistema visual a Historia y Movimiento Scout.
- [ ] Renovar Eventos, BAUEN, jamborees y agenda pública.
- [ ] Renovar Archivo, Scoutpedia, locales y galerías públicas.
- [ ] Renovar páginas de Manada, Tropa, Pioneros, Rovers, Educadores y Comité.
- [ ] Renovar Contacto, perfiles públicos, acceso y estados de error.
- [ ] Revisar navegación móvil, tablet y escritorio en todas las rutas públicas rediseñadas.

### Plataforma interna

- [ ] Renovar shell, navegación lateral/móvil y encabezados.
- [ ] Renovar dashboard, anuncios, agenda, documentos, narrativas, planificación, galería y mensajes.
- [ ] Renovar perfil, configuración, usuarios, grupos, subidas y pantallas de autenticación.
- [ ] Mantener `RequireMemberAuth`, `RequireApproval`, `AdminGuard` y los flujos Supabase/local.

### Revisión final

- [ ] Revisar teclado, foco, contraste, textos alternativos y `prefers-reduced-motion` en cada bloque.
- [ ] Confirmar que las cifras actuales del grupo sigan vigentes antes de publicar.
- [ ] Corregir errores de tipos, ESLint, Hallmark y build que aparezcan al integrar todas las rutas.
- [ ] Actualizar este archivo al terminar cada bloque y anotar aquí cualquier archivo nuevo.

## Continuación para otra IA

1. Leer `AGENTS.md` y este archivo; confirmar que la rama activa sea `nueva-gui-beta`.
2. Leer `C:\Users\usuario\.agents\skills\hallmark\SKILL.md` y `.hallmark/preflight.json` antes de elegir nuevos estilos o material.
3. Completar Historia y Movimiento Scout como siguiente bloque público; usar `.hallmark/shots/historia-desktop.png` y `movimiento-desktop.png` como referencia y conservar rutas y lógica.
4. Reutilizar fotografías, textos y cifras existentes. No inventar testimonios ni métricas; confirmar las cifras antes de publicar.
5. Después de cada bloque, revisar en móvil y escritorio, actualizar las tareas de arriba y registrar los resultados de tipos/lint/Hallmark.
