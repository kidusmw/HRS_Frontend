# M7 — Route and role inventory

**Status:** source inventory, documentation only. No route ownership transition, auth protocol, deployment change or business implementation authorized. The route-level API column identifies relevant declared endpoint families and inspected client API modules; it is not a runtime call graph or a verified wire contract.

## 1. Exact source baseline

| Repository | Develop revision inspected | Frozen/main reference |
| --- | --- | --- |
| Frontend | `95e8d773156ac7ce1f1732cbaa072d35bbcabb3b` (R06 integrated, tree `d33c6ba6edd5d171405113017aaf4396620377c8`) | `5a9c8ab40abbfc7a0bf47d2866ea5645af6f4326` |
| Backend | `8f9a24ea3160edbf6597132fa93f80b490e49eb2` | `8efd6b8da51832c0cdb2723429491c58cb30ec8e` |

Frontend sources: [paths](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/routes/paths.ts), [AppRoutes](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/routes/AppRoutes.tsx), [RoleGuard](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/routes/guards/RoleGuard.tsx), [AuthGuard](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/routes/guards/AuthGuard.tsx), [role helpers](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/routes/helpers.ts), [auth DTO](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/apps/legacy/src/features/auth/mappers/userMapper.ts), feature API modules under apps/legacy/src/features, [Vercel config](https://github.com/kidusmw/HRS_Frontend/blob/95e8d773156ac7ce1f1732cbaa072d35bbcabb3b/vercel.json). Backend sources: [API routes](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/routes/api.php), [role enum](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/app/Enums/UserRole.php), [middleware registration](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/bootstrap/app.php), [RoleMiddleware](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/app/Http/Middleware/RoleMiddleware.php), [EnsureVerifiedAccount](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/app/Http/Middleware/EnsureVerifiedAccount.php), [EnsureCurrentWriteAuthority](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/app/Http/Middleware/EnsureCurrentWriteAuthority.php), [LoginController](https://github.com/kidusmw/HRS_Backend/blob/8f9a24ea3160edbf6597132fa93f80b490e49eb2/app/Http/Controllers/Api/Auth/LoginController.php). Architecture V1.1 §§5–6, 10–11, 16. Source counts established by matching exact path keys to React Router registrations and counting explicit HTTP route declarations; not a Laravel runtime route:list or a deployment probe.

## 2. Exhaustive declared legacy URL inventory

43 path constants, 43 distinct router registrations, zero missing/duplicate constant references; 39 page routes + 4 root redirects. One additional wildcard not-found handler. All existing URLs remain React-owned for deployed routing; SvelteKit foundation routes are separately served in qualification, not production migration. All endpoint paths below are relative to /api unless stated otherwise.

| Browser URL | Experience | Observed frontend role/shell | Page or redirect | Relevant backend API family | Migration sensitivity | Current owner |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Marketplace | Public | Explore | GET customer/hotels; GET system/settings (shell where used) | Public browsing | React |
| `/hotels/:id` | Marketplace | Public; client for booking | HotelDetail | GET customer/hotels/{id}, reviews, availability, checkin-dates, checkout-dates; POST customer/reservation-intents | Inventory, booking, payment recovery | React |
| `/profile` | Marketplace | Customer shell; no route guard | Profile | GET/PUT profile; PUT profile/password (multipart update uses POST + _method=PUT) | Verified identity; account change | React |
| `/reservations` | Marketplace | Customer shell; no route guard | Reservations | GET customer/reservations, customer/reviews/mine; POST customer/reviews | Ownership and review eligibility | React |
| `/payment/return` | Marketplace | Customer shell; no route guard | PaymentReturn | GET customer/payments/status | Callback, uncertainty, authenticated reconciliation | React |
| `/login` | Shared auth | Public | LoginPage | POST login; POST password/forgot; GET auth/google/redirect | Shared sign-in and role landing | React |
| `/register` | Shared auth | Public | RegisterPage | POST register | Client registration and verification | React |
| `/verify` | Shared auth | Public | VerifyEmailPage | GET email/verify/{id}/{hash}; POST email/verification-notification (backend capability; UI call verify separately) | Signed-link lifecycle | React |
| `/reset-password` | Shared auth | Public | ResetPasswordPage | POST password/reset | Token validity and recovery | React |
| `/oauth/google/callback` | Shared auth | Public callback | GoogleOAuthCallback | GET auth/google/callback | State, code exchange, identity | React |
| `/super-admin` | Console | superadmin destination | Redirect → /super-admin/dashboard | None | Destination guard | React |
| `/super-admin/dashboard` | Console | superadmin alias | Dashboard | GET super_admin/dashboard/metrics | Platform metrics | React |
| `/super-admin/users` | Console | superadmin alias | Users | GET/POST super_admin/users; GET/PUT/DELETE users/{id}; PATCH activate/deactivate; POST reset-password | Privileged lifecycle | React |
| `/super-admin/hotels` | Console | superadmin alias | Hotels | GET/POST super_admin/hotels; GET/PUT/DELETE hotels/{id} | Platform hotel ownership; multipart method spoof | React |
| `/super-admin/logs` | Console | superadmin alias | Logs | GET super_admin/logs, logs/{id} | Privileged audit | React |
| `/super-admin/backups` | Console | superadmin alias | Backups | GET super_admin/backups; POST backups/full, backups/hotel/{hotelId}; GET backups/{id}/download | Privileged backup/download | React |
| `/super-admin/settings` | Console | superadmin alias | Settings | GET/PUT/POST super_admin/settings/system; GET/PUT settings/hotel/{hotelId} | System and hotel settings | React |
| `/super-admin/payment-options` | Console | superadmin alias | PaymentOptions | GET super_admin/settings/system | Read-only Chapa display; no new provider capability | React |
| `/super-admin/profile` | Console | superadmin alias | Profile | GET/PUT profile; PUT profile/password | Identity | React |
| `/admin` | Partner | admin destination | Redirect → /admin/dashboard | None | Destination guard | React |
| `/admin/dashboard` | Partner | admin | Dashboard | GET admin/dashboard/metrics | Hotel metrics | React |
| `/admin/users` | Partner | admin | Users | GET/POST admin/users; GET/PUT/DELETE users/{id} | Hotel staff lifecycle | React |
| `/admin/rooms` | Partner | admin | Rooms | GET/POST admin/rooms; GET/PUT/DELETE rooms/{id}; room-images CRUD | Hotel inventory configuration | React |
| `/admin/settings` | Partner | admin | Settings | GET/PUT admin/settings; GET/POST hotel-logo; hotel-images CRUD | Hotel configuration/media | React |
| `/admin/logs` | Partner | admin | Logs | GET admin/logs, logs/{id} | Hotel audit scope | React |
| `/admin/profile` | Partner | admin | Profile | GET/PUT profile; PUT profile/password | Identity | React |
| `/admin/backups` | Partner | admin | Backups | GET/POST admin/backups; GET backups/{id}/download | Hotel backup and file authorization | React |
| `/admin/payments` | Partner | admin | Payments | GET admin/payments, payments/{id} | Read-only payment reporting | React |
| `/manager` | Partner | manager destination | Redirect → /manager/dashboard | None | Destination guard | React |
| `/manager/dashboard` | Partner | manager | Dashboard | GET manager/dashboard | Hotel operational metrics | React |
| `/manager/bookings` | Partner | manager | Bookings | GET manager/bookings | Hotel booking list/filter | React |
| `/manager/reports` | Partner | manager | Reports | GET manager/reports | Reporting and date semantics | React |
| `/manager/occupancy` | Partner | manager | Occupancy | GET manager/occupancy | Date/occupancy correctness | React |
| `/manager/operations` | Partner | manager | Operations | GET manager/attendance, activities, alerts; POST attendance (family capability) | Operational oversight; page-specific actions to verify | React |
| `/manager/profile` | Partner | manager | Profile | GET/PUT profile; PUT profile/password | Identity | React |
| `/manager/employees` | Partner | manager | Employees | GET manager/employees; attendance API family | Hotel receptionist visibility | React |
| `/manager/overrides` | Partner | manager | Overrides | GET/POST manager/overrides | Authorization and audit | React |
| `/receptionist` | Partner | receptionist destination | Redirect → /receptionist/dashboard | None | Destination guard | React |
| `/receptionist/dashboard` | Partner | receptionist | Dashboard | GET receptionist/dashboard | Hotel operational metrics | React |
| `/receptionist/reservations` | Partner | receptionist | Reservations | GET/POST receptionist/reservations; PATCH reservations/{id}/confirm, cancel, check-in, check-out; availability dates and available rooms | Walk-in, lifecycle and concurrency | React |
| `/receptionist/rooms` | Partner | receptionist | Rooms | GET receptionist/rooms, rooms/available; PATCH rooms/{id}/status | Hotel room-state changes | React |
| `/receptionist/reports` | Partner | receptionist | Reports | GET receptionist/reports | Hotel operational reporting | React |
| `/receptionist/profile` | Partner | receptionist | Profile | GET/PUT profile; PUT profile/password | Identity | React |
| `*` | Shared fallback | Any | NotFoundPage | None required | Unknown URL/HTTP status | React |

Role counts: Marketplace/customer 5; shared auth 5; Console 8 pages + 1 redirect; Partner admin 8 pages + 1 redirect, manager 8 pages + 1 redirect, receptionist 5 pages + 1 redirect. Shell notifications and system settings span pages: admin/manager/super_admin notifications list/read where applicable; public system settings. Do not infer every listed API operation is used by every page. Runtime and full per-operation contract evidence belongs to REST Integration.

## 3. Roles and security authority

| Canonical Laravel role | Legacy frontend spelling | Landing route | Scope to prove |
| --- | --- | --- | --- |
| Anonymous (not a role) | No authenticated user | / | Public discovery and public auth routes only |
| client | client | / | Own verified profile, reservations, payments/reviews; public hotel reads |
| receptionist | receptionist | /receptionist/dashboard | Assigned hotel, permitted operational mutations |
| manager | manager | /manager/dashboard | Assigned hotel, employees, reporting, overrides |
| admin | admin | /admin/dashboard | Hotel-scoped staff, rooms, settings, payments, logs, backups |
| superadmin | superadmin or super_admin | /super-admin/dashboard | Explicit platform privileges; no implicit access to every role-specific route |

Backend enum has exactly five roles; legacy DTO mapper normalizes superadmin to super_admin, RoleGuard accepts both aliases only for Console. Backend uses superadmin and API prefix super_admin; browser path is super-admin. Normalize at a single wire/host boundary in future; reject unknown roles explicitly, do not invent a role hierarchy. Legacy getHomeForRole falls back to / for unknown/missing roles; this is observed behavior, not proposed authorization policy.

29 staff pages are wrapped in exact RoleGuard allowlists (8 + 8 + 8 + 5). Four role-root redirects are not themselves guarded; destination guards apply. RoleGuard checks Redux isAuthenticated and role, redirecting unauthenticated to /login and mismatched roles to getHomeForRole. AuthGuard exists but AppRoutes does not use it. CustomerLayout has an effect clearing auth for non-client users; /profile, /reservations and /payment/return are not route-guarded. Their API-dependent behavior is not evidence of safe client gating: customer Profile fetches profile on mount, Reservations concurrently fetches reservations/reviews, PaymentReturn polls authenticated payment status. Axios 401 clears stored credentials and redirects to login. Treat customer private pages as explicit protected-UX requirements, not public data access. No behavioral change in M7.

Laravel is authoritative. Backend RoleMiddleware invokes EnsureVerifiedAccount (matching current credential, active account, verified email) before exact enum-role allowlist. Manager additionally has manager.hotel. Staff groups use write.authority, checking current write authority on non-safe HTTP methods; separate controller/policy checks are still required for hotel/resource ownership and operation-specific rights. Frontend role flags, hotel IDs, query parameters and disabled buttons are not authorization. Customer authenticated group is auth:sanctum + account.verified, not a route-level role:client group; customer-only operation/ownership guarantees must be confirmed at controller/policy/test boundaries, not inferred from prefix. Profile endpoints shared across verified roles. Logout uses auth:sanctum without account.verified.

## 4. Backend route family reconciliation

113 explicit GET/POST/PUT/PATCH/DELETE declarations in routes/api.php (exclude implicit HEAD, framework/vendor routes and console routes). The following is a static grouped count, not proof that any runtime route, payload or middleware contract has been qualified.

| API family | Count | Declared boundary |
| --- | ---: | --- |
| Public auth/system settings | 9 | Register, login, Google redirect/callback with web middleware and session lock, verification/resend throttle, password forgot/reset, settings |
| Public customer | 6 | Hotels list/detail/reviews, availability and check-in/out dates |
| Provider-facing callbacks | 2 | POST webhooks/chapa, GET payments/chapa/verify; distinct from frontend payment return |
| Logout | 1 | auth:sanctum |
| Verified account and customer operations | 9 | auth:sanctum + account.verified; profile (3), customer (6: intent, status, refund, reservations, review list/create) |
| Legacy staff creation | 1 | auth:sanctum, role:admin,superadmin, write.authority |
| Admin | 32 | auth:sanctum, role:admin, write.authority; hotel-scoped intent |
| Manager | 13 | auth:sanctum, role:manager, manager.hotel, write.authority |
| Receptionist | 13 | auth:sanctum, role:receptionist, write.authority |
| Super admin | 27 | auth:sanctum, role:superadmin, write.authority |
| Total | 113 | No API ownership moves |

Not all backend capabilities have a dedicated UI: refund endpoint, /staff compatibility alias, callback/webhook, notification actions and several resource-detail operations. No new refund UI or payment-provider integration inferred. Super-admin payment options page currently reads settings, displays Chapa always enabled and Stripe/Telebirr coming soon; preserve actual capabilities, not placeholder promises. Laravel web.php has GET / welcome, bootstrap registers /up. Laravel /api/*, /sanctum/* and actual auth/provider/health endpoints must never be caught by a frontend SPA fallback. Do not assume /sanctum/csrf-cookie is ready for the intended SPA flow solely because Sanctum is installed.

## 5. Current auth and serving constraints

Legacy authSlice persists auth_token and auth_user in localStorage; Axios attaches bearer tokens and defaults VITE_API_BASE_URL to http://localhost:8000/api. Legacy Google callback exchanges code/state with the backend; provider redirect/verification/reset links and payment return URL need explicit configuration evidence before transfer. Legacy PaymentReturn reads tx_ref from URL or sessionStorage, polls payment status; no inference of successful payment from callback URL. New SvelteKit uses client-only layout (ssr=false, prerender=false), existing / and /foundation qualification pages, not real product auth.

Backend LoginController issues personal access tokens; bootstrap/app.php does not call statefulApi() in pinned source. Google OAuth uses web session for state but that is not evidence of Sanctum SPA authentication. Target new host uses verified first-party Sanctum session/cookie/CSRF flow; no credential transfer, new JWT, token-to-session exchange or localStorage session adoption. Legacy and new identity boundaries must remain separate until approved and proven (Architecture §11.1).

Root Vercel config builds apps/legacy/dist with a catch-all rewrite to index.html. No current single-deployment dual-SPA routing rule is established. R06 develop integration Vercel commit status succeeded; this is build/deployment evidence, not live API, deep-link or authentication proof. Hosted API localhost fallback and backend origin/CORS compatibility remain R04-D/main blockers. Svelte / and /foundation are development/qualification only; / overlaps React home, so cannot publish both under one origin without explicit dispatch rules. Static assets need distinct ownership/base paths; unknown route may render UI not-found with HTTP 200. Preserve existing URLs, refresh, history and query parameters.

## 6. Migration ownership proposal (not authorization)

| Stage | Marketplace | Shared auth/callbacks | Console | Partner | API/static/fallback |
| --- | --- | --- | --- | --- | --- |
| Current M7 / L4 | React | React | React | React | Laravel API; existing legacy Vercel routing |
| Application Foundation | React | React | React | React | Isolated Svelte skeleton/gallery and serving trial only |
| REST Integration | React | React until explicit single-owner decision | React | React | Qualify session, HTTP policy, identity, callbacks, routing dispatch |
| Console pilot | React | Explicit per-URL owner before any cutover | Proposed Svelte /super-admin and children as coherent group | React | Approved dispatch, asset and rollback map required |
| Partner | React | Same explicit policy | Svelte if prior gate accepted | Proposed Svelte role-group migration | Validate each tenant-sensitive journey |
| Marketplace last | Proposed Svelte after public, account, inventory and financial gates | Transfer only after approved callback/sign-in/recovery contract | Prior accepted owner | Prior accepted owner | Legacy retirement requires separate approval |

The sequence follows Architecture §16 (Console → Partner → Marketplace), not a request to cut over anything now. Ownership remains React for every existing URL until separately authorized; proposed future stage owners are conditional. Do not create placeholder product routes as if migration already approved. Decide actual shared /login, /register, /verify, /reset-password, /oauth/google/callback, /payment/return ownership, login return paths, session mismatch/logout UX, origin topology, asset routing and rollback separately before real coexistence. No preference for proxy vs separate origins asserted.

## 7. Acceptance matrix for later implementation

| Journey | Required evidence before relevant rollout |
| --- | --- |
| Public discovery and hotel detail | Guest direct entry/refresh; invalid hotel ID; availability and review loading/error/empty states; no private requests leaked |
| Authentication and recovery | Anonymous and each role landing; unverified/inactive/expired identity; password reset/verification/OAuth state and redirect validation; browser back and return path; real backend cookies/CSRF before integrated rollout |
| Customer profile/reservations | Own data only, verified account, no cross-user access, canceled/late responses cannot restore old private data |
| Console | Wrong role denied; platform user/hotel operations, audit and backup authorization; file/download failure; read-only payment options |
| Partner | Same-role cross-hotel denied; revoked authority; role change, attendance/overrides, report dates, room status and booking transitions |
| Booking/payment | Authoritative prices, inventory conflict, duplicate prevention, lost response and uncertain outcome reconciliation; callback missing local reference; provider simulation, not real funds |
| Coexistence | Full navigation between owners in both directions, direct links, refresh/history, callback and asset dispatch, unknown URL behavior, API not intercepted; rollback of one coherent group |
| Session isolation | A→B identity/tenant switch with delayed responses; clear private state/cache, cancel requests/retries, verify server revocation; no credential sharing |

## 8. Disposition and next gates

- M7 source inventory: all declared browser paths, wildcard, roles, route-level API boundaries and current/proposed ownership recorded. Not a new route implementation or complete runtime/API security audit. No Laravel tests or runtime route list executed by this increment; no live Vercel/API probe, provider or database tests. Pin/reconfirm backend revision and actual endpoint schemas/controller policies before REST work.
- R06 integration authorized by owner and completed in PR 86; repeat focused review omitted as recorded in PR/merge disposition. R05 independent foundation approval remains historical basis; no additional independent review claimed.
- L4 dependency isolation: qualify hoist reduction before substantial Application Foundation; L7 before actual telemetry activation. Existing backend security/financial/database gates unchanged. M7 inventory does not certify backend main/develop readiness.
- Application Foundation: after L4, implement route/layout/error/portable SSR-hydration fixture and minimal production-like serving proof; no real authenticated route transfer until REST Integration gates. Main remains frozen pending actual hosted API/deployment qualification and explicit approval.

No application code, route configuration, backend, dependencies, lockfile or hosting changes in M7.
