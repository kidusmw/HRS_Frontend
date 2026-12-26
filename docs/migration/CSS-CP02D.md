# CSS-CP02D — Batch of ten primitives

Base: CP02C aadbff09cc9cd1c91c4e6d26b82c3e92e3c92166.

Scope: Checkbox, Switch, Avatar, Spinner, Alert, Breadcrumb, Collapsible, Table, Tabs and ScrollArea. Collapsible is already unstyled; retain it and verify its behavior without introducing CSS. Nine other primitives receive native CSS Modules. Keep public props, slots, Radix primitives and caller classes. Keep peer marker, ring/shadow and selected border utility fragments for compatibility, as documented in CP02C. Spinner gains reduced motion (deliberate). Component-layer declarations do not establish exact precedence for all legacy state overrides; measure existing patterns and document differences. No dependency or API changes.

Batch policy: each primitive needs a caller inventory, public-contract checks and browser fixture coverage before approval. One batch PR and consolidated report; independently review changes and preserve rollback by logical commits. Full-page and other browser engines remain separate gates.
