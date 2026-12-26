# CSS-CP01-R04 — Portable TypeScript foundation (bounded slice)

Base: R03 commit 354104464baee0c77656a9a059419f4f80fe8f2e.

This slice strengthens framework-independent API types without changing endpoints, payload construction, UI, auth or dependencies. Typed admin wire payloads preserve field spelling, omission and null/false semantics. Manager dashboard removes a catch that only rethrows and supplies the response generic. Customer metadata and receptionist pagination links are opaque and unused at these boundaries; unknown accurately describes unverified external metadata without assuming a schema. User DTO role becomes string instead of the redundant Role | string union; role mapping behavior is unchanged.

Targeted baseline reduction: 13 errors and one warning. Authentication error handling, runtime response validation, role validation, hotel FormData conversion and React-specific debt are deliberately deferred. No new suppression or lint-rule changes. Tests assert outgoing admin request contracts for omission, false/null, field mapping and room creation behavior. They do not verify live backend semantics. Existing type declarations are not runtime validation.

Validation: require frozen install, lint gate, formatting, TypeScript build and tests on the committed candidate. Independent review, browser parity and dependency security remain pending.
