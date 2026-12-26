# CSS-CP02B — Native Badge, Card and Label

Base: CSS-CP02A commit 0b4366bdcc61cd78184d32d4944270dd75485c9e. Candidate only.

Migrate Badge (including exported badgeVariants and asChild), all seven Card slots, and Radix Label to colocated CSS Modules. Keep CVA and cn during coexistence. Native defaults live in the components layer; remaining caller utilities retain precedence. The conditional border padding of CardHeader/Footer and Label's group/peer selectors explicitly bridge existing caller classes until those callers migrate. Preserve light/dark values, variants, layout, SVG sizing, focus/invalid and disabled states. Native ring and shadow declarations express visible effects directly rather than reproducing Tailwind's internal zero-shadow scaffolding.

Validate the pinned caller inventory, default/override computed styles, hover, keyboard focus, invalid and disabled states, and actual component layout in Chromium. Unit tests cover export and DOM contracts. Potential differences in compounded state utilities or override precedence require explicit review. No dependency, backend or API changes. Full-page and cross-browser parity remain separate gates.
