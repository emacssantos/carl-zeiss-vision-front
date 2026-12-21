# Angular Product Management Frontend — Development Plan

## Goal

Build a modern, responsive Angular (v22) standalone app that replaces the placeholder sign‑in screen. The app manages products and inventory via the Carl Zeiss Vision REST API. It keeps the ZEISS visual identity, provides full CRUD for products, search, stock filtering, and add/decrement stock, plus a clean login flow. All nine API endpoints are consumed; generated six‑digit product IDs are displayed read‑only. Authentication uses JWT Bearer tokens obtained from `POST /api/auth/login`.

## Current repository and contract findings

- The frontend is an Angular 22 standalone application, using TypeScript, SCSS, Angular CLI, and Vitest.
- The current root component is a static sign-in screen with no routing, API service, product model, or HTTP client configuration; its tests currently assert the sign-in experience.
- The public API contract was reviewed from https://github.com/emacssantos/carl-zeiss-vision-api (C# .NET back-end). Local development endpoint: `https://improved-space-xylophone-97qrqxwrxrg5h9pvr-5006.app.github.dev`.
- Product field names, required-field rules, success/error response formats, and exact status codes must be confirmed against the API's OpenAPI/Swagger document or source before implementation. Do not invent a frontend-only product schema.

## API integration scope

| Capability | API request | Frontend behavior |
| --- | --- | --- |
| List products | `GET /api/products` | Load and display products, including available stock for each item. |
| Create product | `POST /api/products` | Submit only the API-defined writable fields; show validation/API errors and refresh the list on success. |
| Read product | `GET /api/products/{id}` | Load a product for a details view or edit flow, if needed by the confirmed contract. |
| Update product | `PUT /api/products/{id}` | Edit API-defined fields, submit, and refresh the affected product/list on success. |
| Delete product | `DELETE /api/products/{id}` | Ask for confirmation, delete, and refresh the list on success. |
| Decrement stock | `POST /api/products/{id}/decrement-stock/{quantity}` | Collect a positive whole-number quantity, call the API, and show updated stock after success. |
| Add to stock | `POST /api/products/{id}/add-to-stock/{quantity}` | Collect a positive whole-number quantity, call the API, and show updated stock after success. |
| Search by name | `GET /api/products/search?name={name}` | Provide partial-name search; reflect the API results and support clearing the query. |
| Filter by stock range | `GET /api/products/stock-level?min={min}&max={max}` | Collect a valid range and show matching products, including available stock. |

The API is authoritative for generated identifiers, validation, stock rules, and persistence. The UI must not generate or edit product IDs; display the API-generated six-digit ID as returned. Treat the six-digit uniqueness requirement as a backend guarantee, not a frontend responsibility.

## Proposed user experience

1. **Product inventory page:** Branded application header, clear page title, primary “Add product” action, product count/summary if derivable from loaded data, and a responsive table or card layout. Show each product's API-defined identifying/details fields and available stock.
2. **Search and stock filtering:** Search by partial product name and filter by minimum/maximum stock. Keep active filters visible, allow clearing them, and avoid silently combining filters unless the API supports that behavior. Confirm whether an empty search is valid before issuing a request.
3. **Product create/edit flow:** Use an accessible dialog or dedicated route with fields derived from the confirmed API DTOs. Mirror documented required/value constraints in the UI while retaining server validation as the final authority. Do not expose a product ID input.
4. **Stock actions:** Provide explicit add/decrement controls on a product. Require a positive integer quantity, prevent duplicate submissions while pending, and display API errors such as insufficient stock without pretending the operation succeeded.
5. **Delete flow:** Require confirmation before destructive action and remove the item only after a successful API response.
6. **Async and accessibility states:** Provide loading, empty, error, and success feedback; use semantic labels, keyboard-operable controls, visible focus, and appropriate live status announcements. Ensure usability at mobile and desktop widths.

## Suggested Angular structure

Keep the existing standalone Angular setup and introduce feature-focused code rather than placing all behavior in the root component. Example organization (adjust to the existing naming conventions during implementation):

```text
src/app/
  app.config.ts          # global providers (router, HttpClient, interceptors)
  app.routes.ts          # route definitions
  core/
    api/                 # ApiClientService: base URL, Bearer auth, error mapping, typed requests
    auth/                # AuthService: login, logout, token storage, isAuthenticated
    models/              # contract DTOs (Product, ProductType, requests, responses)
  common/                # reusable UI components (see "Common components" below)
    input/               # AppInputComponent: label + hint + inner validation + error display
    button/              # AppButtonComponent: variant + loading + disabled states
    grid/                # AppGridComponent: table grid with columns, empty state, pagination
    card/                # AppCardComponent
    badge/               # AppBadgeComponent
  features/
    auth/login/          # LoginPage + LoginService (calls POST /api/auth/login)
    products/
      inventory/         # InventoryPage + ProductService (all nine product endpoints)
      create/            # product create/edit form page
      stock/             # stock adjust (add/decrement) actions
```

- Enable Angular `HttpClient` in the application providers and centralize endpoint construction and typed requests in the core API client service.
- Use the API's exact DTO field names and JSON types (camelCase over the wire). Keep transport types distinct from any presentation-only view model if mapping is needed.
- Use Angular signals for local/loading/filter/UI state and computed values for inexpensive derived summaries. Keep the server as the source of truth for search and stock-range results.
- Attach the JWT access token from the AuthService to every product request via the Authorization header (`Bearer {token}`); on 401 redirect to login.
- Store the API base URL in environment/runtime configuration appropriate to deployment. For local development, configure a dev proxy or the API's CORS policy; do not hardcode a machine-specific URL.
- Handle HTTP failures explicitly and present useful, non-sensitive messages. Error responses use RFC 7807 problem+json (`{ title, detail, status, code, errorCode }`).

## Implementation phases

### 1. Confirm API contracts and local integration

- Obtain the API's OpenAPI/Swagger specification or source and verify DTOs, required fields, validation limits, route parameter types, response bodies, content types, and status/error formats for all nine endpoints.
- Confirm API base URL, local startup instructions, CORS/proxy requirements, and whether authentication is required.
- Confirm business behavior for zero-stock products, insufficient-stock decrements, invalid ranges, not-found IDs, duplicate names (if relevant), and concurrent stock changes.

### 2. Establish the Angular application shell

- Replace the placeholder sign-in screen with the inventory-oriented shell and navigation appropriate to the confirmed scope.
- Add routes for the inventory and, if useful, product detail/edit views.
- Add API configuration and `HttpClient` providers; keep the application compatible with the repository's Angular 22/tooling setup.

### 3. Implement product data access

- Define contract-aligned product and request types.
- Implement typed methods for all nine endpoints, encoding path/query parameters safely.
- Add clear loading/error behavior and mutation refresh behavior; avoid optimistic stock updates unless the API provides a reliable returned product state and reconciliation strategy.

### 4. Build product and stock workflows

- Implement inventory list, product create/read/update/delete, partial-name search, stock-range filtering, and add/decrement stock controls.
- Add client-side validation matching the verified API rules and show server-side validation failures accessibly.
- Verify that lists always render each product's available stock and that generated IDs are read-only.

### 5. Polish and verify

- Apply responsive ZEISS-inspired styling, accessible interaction states, confirmation patterns, and loading/empty/error/success states.
- Update the starter tests that assert sign-in so they cover product management instead.
- Run focused unit tests for service URL/parameter/body mapping and UI workflows, then run `npm test` and `npm run build`.
- Manually verify all nine endpoint flows against a running API, including that stock changes and product edits are reflected after API success.
- Update the project README with API configuration, local run instructions, and any required backend setup.

## Acceptance criteria

- The app consumes all nine listed endpoints using the API's verified contracts.
- The inventory displays the server-generated six-digit product ID and available stock for every returned product; the UI neither creates nor edits IDs.
- Product creation and updates validate required/invalid values in the UI and surface server validation errors.
- Users can search partial product names, filter by stock range, perform all CRUD actions, and add/decrement stock.
- Successful changes are reflected in the UI from authoritative API data; failed requests do not create success-shaped state.
- Loading, empty, and error states are understandable; core flows are keyboard accessible and work responsively.
- Tests and production build pass, and the README explains how to configure and run the frontend with the API.

## Contract-dependent decisions to resolve before implementation

- Exact product DTO fields, JSON naming/casing, writable fields, and all validation constraints.
- Whether `GET /api/products/{id}` is intended for a detail page, edit initialization, or both, and what each endpoint returns on success.
- Error payload format and status codes, especially validation, not-found, conflict, and insufficient-stock responses.
- Whether stock-range bounds are inclusive and whether `min`/`max` are required, optional, or constrained.
- API URL/authentication and local CORS/proxy setup.
