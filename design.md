# Design: Grupo Scout Séptimo

The shared system for the complete public site and member platform redesign. Preserve product behavior, routes, content and permissions; redesign composition and visual hierarchy around them.

## System

- Genre: editorial
- Shape of the first page: photographic field guide with an indexed chapter system
- Theme: Brand (by request)
- Axes: warm paper / Fraunces and DM Sans / scout red, yellow and charcoal · posture: committed
- Core idea: a living scout atlas, built from real group photographs, chapter markers, field notes and clear paths into the community.
- Avoid: generic template heroes, repeated equal-card grids, decorative gradients, copy invented to fill a section, or visual-only controls.

## Tokens

`src/styles/nueva-gui/tokens.css` is the source of truth. Keep color and type values in tokens; use the shared spacing and type scales.

- Paper and warm neutrals carry long-form public content.
- Charcoal carries mastheads, navigation, member tools and high contrast areas.
- Scout red marks primary actions, active routes and strong editorial moments.
- Scout yellow marks current location, focus, chapter index and secondary emphasis.
- Fraunces is the display face; DM Sans is the interface and body face.
- Reuse optimized local photography in `src/assets/`. Preserve real content and only show supplied facts.

## Composition

- Public pages have a shared masthead and contact colophon. Each page gets a composition that fits its content: photo-led welcome, timeline, magazine index, event schedule, unit field guide or contact desk.
- The member platform has a persistent desktop navigation rail, a mobile drawer, a compact page header and task-first content. Forms and resource lists keep their actions close to their context.
- Use capped containers and responsive columns. Collapse side-by-side content into a readable single column on small screens; avoid horizontal overflow at 320 px.
- Cards are reserved for bounded records and choices. Long-form sections, metrics, navigation and timelines use rows, index marks, editorial columns and open surfaces.

## Controls

- Primary: scout red fill · compact square corner · minimum 44 px target.
- Secondary: transparent or paper surface with a clear rule · same height and focus treatment.
- Inputs, menu items, tabs, dialogs and feedback states use the same ink, paper, red, yellow and rule tokens.
- Focus is visible in scout yellow with offset. Every state remains usable by keyboard and touch.

## Motion and accessibility

- Character: calm. Use short opacity and transform transitions for feedback only.
- Honor `prefers-reduced-motion`; content is visible without scripts and never depends on animation.
- Preserve labels, descriptions, names, IDs, form submission, active-route semantics and image alternatives.
- Maintain readable contrast, semantic headings and generous touch targets across desktop, tablet and mobile.

## Exports

Tokens live in `src/styles/nueva-gui/tokens.css`; shared primitives remain in `src/components/ui/` and change styles without changing their structure or behavior.
