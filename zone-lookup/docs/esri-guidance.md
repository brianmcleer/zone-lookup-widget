# Esri guidance check

Zone Lookup 1.6.1, checked 4 December 2026 against Esri's developer guidance for the ArcGIS Maps SDK for JavaScript (5.2.0, as shipped with Experience Builder 1.22), ArcGIS authentication and Calcite. Esri has no Experience Builder guidance, so the SDK points apply to the map code only; jimu and jimu-ui code is left as it is.

| Esri's point | What the widget does | How it was checked |
|---|---|---|
| No deprecated `esri/widgets` | None used. Modules: `esri/rest/locator`, `FeatureLayer`, `GraphicsLayer`, `Graphic`, simple symbols, `Point`. | Source grep; `tests/esri-check.test.cjs` |
| Queries start from `layer.createQuery()` so the layer's filter is kept | The zone query starts from `createQuery()` on a layer that carries the app's `definitionExpression`. Cascade layers are configured by URL and have no filter. | Code read; test |
| Values in `where` clauses are quoted and escaped | No user value goes into a `where` clause. Every query is spatial (point intersects polygon). | Code read |
| Query by field name, show the alias | Templates use field names; settings list field names. | Code read |
| Long work can be cancelled | Each lookup has an `AbortSignal` on its queries and `goTo`; geocoding (suggest, address search, reverse geocode) has its own. A new search or unmount cancels the old one; a cancelled request is not shown as an error. | Code read; test |
| Hidden layers still query | Lookups query the service URL, not the map layer view. | Code read |
| Local coordinate systems | Recent searches keep the spatial reference and rebuild a real `Point`. Message-action points are made into `Point`s with their spatial reference. A map click with no address is projected to WGS84 with `projectOperator` for its label. | Test |
| Popups, highlights, watches, `view.ui`, breakpoints | Not used. The map click stops propagation while click mode is on, so the map popup does not open; popups are never forced on or off. Highlight is drawn in the widget's own graphics layer. | Source grep; test |
| No `__esri` types in widget code | None outside the editor shims. | Source grep |
| No secrets in the app | No key or token is stored. Geocoding and queries run as the signed-in user through the SDK. The beacon strips tokens from error text. | Code read |
| Accessible names, keyboard, announcements | Icon buttons have labels; results use a polite, atomic live region; focus moves to results. | Code read; existing tests |
| Reduced motion | CSS animations stop under `prefers-reduced-motion`; map moves skip the animation too. | Code read; test |
| Strings from translation files | Share text lines and the message action label (`_action_lookUpLocation_label`) are in `translations/default.ts` and all 39 locales. Console messages stay English (developer only). | Test |
