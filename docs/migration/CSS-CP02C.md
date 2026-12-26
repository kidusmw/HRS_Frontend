# CSS-CP02C — Native form primitives

Base: CP02B 1126978e3c300156bc3fee2055ff44cbd5ca83ec. Candidate only.

Button, Input and Textarea use colocated native CSS Modules for layout, typography, variants, dimensions, dark/hover/disabled states and field-specific selectors. Preserve Button's CVA export and Radix Slot, refs, DOM props, value handling and caller className. Calendar calls buttonVariants directly and composes ring, icon and dimension utilities.

Temporary compatibility exception: retain the original ring/invalid-border, shadow-xs, dark outline border, responsive field typography, Button gap and direct-SVG conditional padding fragments in the TSX components. Browser comparison showed these additional fragments are necessary to preserve existing raw CVA helper, Calendar and caller override precedence. Tailwind ring and shadow utilities compose shared custom properties and existing callers (including Calendar) use them; removing that composition now could drop focus indicators. Remove this bridge only after consumers migrate and browser evidence establishes equivalent ring/shadow and cascade composition. These are partial native conversions, not complete Tailwind-free primitives.

Native component-layer defaults let caller utilities override dimensions/state styles. Compare pinned caller patterns and actual Chromium computed styles, keyboard interactions, file input pseudo-element, responsive fields, calendar navigation/day controls and disabled/invalid states. Document any differences rather than assuming parity. No dependency, routing, API or behavior changes intended. Full-page and cross-browser review remain open.
