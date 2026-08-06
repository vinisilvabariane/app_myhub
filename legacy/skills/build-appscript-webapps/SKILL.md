---
name: build-appscript-webapps
description: Build and evolve Google Apps Script web applications backed by Google Sheets. Use for Apps Script projects with Code.gs and HTML Service, including dashboards, CRUD forms, spreadsheet persistence, responsive interfaces, deployment setup, and reliable google.script.run client-server calls.
---

# Build Apps Script Web Apps

Build the app as a small service: `Code.gs` owns data access, validation, and business rules; `Index.html` owns rendering and user interaction. Follow the established pattern in the local **Minhas Finanças** app unless the target project requires a different structure.

## Required project files

Deliver exactly these three project files unless the user explicitly requests another file:

1. `Code.gs`
2. `Index.html`
3. `README.md`

Do not create `appsscript.json`, separate CSS/JavaScript/HTML partials, or configuration files by default. Put all Apps Script configuration and application behavior in `Code.gs`, and all client markup, styles, and browser code in `Index.html`. Explain setup and deployment only in `README.md`.

## Required spreadsheet

Every app must use a Google Sheets spreadsheet that already exists. Before creating or changing an app, ask the user for that spreadsheet's link if it has not been provided. Extract the ID from the URL segment between `/d/` and `/edit`, then add it to the frozen configuration object in `Code.gs` as `spreadsheetId`.

Open the supplied spreadsheet with `SpreadsheetApp.openById(APP.spreadsheetId)`. Never create a new spreadsheet as a fallback. The app may safely create its own named tab and headers inside the supplied spreadsheet when that tab does not exist; never rename, clear, or repurpose an existing tab without explicit approval.

## Start with the project

1. Inspect `Code.gs`, `Index.html`, and any README before editing. If an existing project has extra files, preserve them unless the user asks to consolidate or remove them.
2. Preserve the app's existing naming, Portuguese/English vocabulary, sheet schema, and visual language.
3. Define the data contract first: the public server methods, accepted payloads, and response shape. Keep it JSON-serializable.
4. Prefer a single read endpoint that returns all data needed to render a view; after a successful mutation, reload that data instead of manually reconciling several DOM fragments.

## Server: `Code.gs`

- Implement `doGet()` with `HtmlService.createTemplateFromFile('Index').evaluate()`, title, and viewport tag. Run idempotent structure setup before returning the UI.
- Keep configuration in one frozen object: the supplied spreadsheet ID, sheet names, and ordered header arrays.
- Create sheets and headers idempotently. Never erase existing user data during setup.
- Treat Sheets as persistence, not as the source of validation. Validate and normalize every value on the server, including required strings, enums, numeric limits, and ISO dates.
- Use stable IDs (`Utilities.getUuid()`), not row numbers, in data returned to the browser.
- Use `LockService.getScriptLock()` around each create/update/delete operation. Always release it in `finally`.
- Read rows once with `getValues()`/`getDisplayValues()`, map them to objects, and write ranges in batches with `setValues()` when possible. Avoid cell-by-cell loops and repeated spreadsheet opens.
- Separate public methods from private helpers. Give helpers a trailing underscore, such as `readEntries_`, `validateEntry_`, `findRowById_`, and `roundMoney_`.
- Reject missing records and invalid state with clear `Error` messages. Return small success objects, for example `{ message: 'Registro salvo com sucesso.' }`.
- Store dates as real `Date` values in Sheets, exchange date-only values with the UI as `YYYY-MM-DD`, and avoid locale-dependent parsing.
- Never expose spreadsheet IDs, secrets, or authorization assumptions in the client. Keep the supplied spreadsheet ID server-side in `Code.gs`.

Suggested public surface:

```javascript
function doGet() { /* serve Index */ }
function setupApp() { /* create/verify sheets */ }
function getAppData(filters) { /* view model */ }
function saveRecord(payload) { /* create or update */ }
function deleteRecord(id) { /* delete by stable ID */ }
```

## Client: `Index.html`

- Keep markup, scoped CSS, and browser JavaScript in `Index.html` unless the project already uses partials. Use `<base target="_top">` and a mobile viewport.
- Build mobile-first by default. Use the current Bootstrap CDN CSS and bundle JavaScript for every new or substantially redesigned interface, using its grid, form controls, buttons, modal/offcanvas, toast, and responsive utilities where appropriate.
- Add a concise custom CSS layer after Bootstrap to establish the app's own colors, typography, spacing, focus states, and visual hierarchy; do not ship an unstyled Bootstrap default.
- Treat a narrow phone viewport as a primary layout: keep tap targets at least 44px where practical, avoid hover-only actions, allow filter rows to scroll horizontally, and use a modal, offcanvas, or dedicated mobile action for dense forms instead of squeezing a desktop sidebar onto the screen.
- Keep one explicit `state` object for loaded data, selected filters, active view, modal state, and charts.
- On `DOMContentLoaded`, bind events once, set defaults, and call `loadData()`.
- Render from state through small focused functions (`renderSummary`, `renderList`, `renderFormOptions`). Escape untrusted text before inserting it into `innerHTML`; prefer DOM APIs when practical.
- Use `google.script.run.withSuccessHandler(...).withFailureHandler(handleError)` for every server call. Disable or show loading while mutations are pending; on success, close the modal, show feedback, and call `loadData()`.
- Provide visible empty, loading, success, and error states. Ask for confirmation before destructive actions.
- Format currency and dates in the browser with `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` and deliberate date helpers; do not let browser timezone conversion change a date-only value.
- Make layout responsive with grid/flex and a small-screen media query. Maintain accessible labels, button text/tooltips, focus states, and sufficient color contrast.

Use this call pattern:

```javascript
function saveRecord(payload) {
  setLoading(true);
  google.script.run
    .withSuccessHandler(function (result) {
      closeModal('recordModal');
      showToast(result.message);
      loadData();
    })
    .withFailureHandler(handleError)
    .saveRecord(payload);
}
```

## Verify and hand off

1. Check server and client names match exactly, including `Index.html` casing.
2. Review each payload field against server validation and sheet headers.
3. Exercise read, create, edit, delete, invalid input, empty sheet, and simultaneous-write paths where applicable.
4. Test a narrow viewport and confirm all modals, tabs, and feedback states work.
5. State the one-time setup function to run, required authorizations, and the deployment update flow: save, run setup, then deploy a new web-app version.

Avoid making structural changes to existing Sheets without an explicit migration plan. When changing headers, support old rows or provide a safe migration rather than assuming a fresh sheet.
