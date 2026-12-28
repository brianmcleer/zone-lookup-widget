# Changelog

All notable changes to the Zone Lookup widget. Newest first.

## 1.6.3 (2026-12-28)

Accessibility (WCAG 2.1 AA, headings).

- Added: the widget now gives the page a level 1 heading. With a banner title, the title is the `<h1>` (it was an `<h2>`). With no banner title, a screen-reader-only `<h1>` carries the placeholder heading, so the look does not change.
- Changed: the placeholder and loading headings are `<h2>` (they were `<h3>`), so heading levels no longer skip.

## 1.6.2 (2026-12-28)

Accessibility (WCAG 2.1 AA), found with axe 4.10.2.

- Fixed: the address box pointed `aria-controls` at the suggestion list even when the list was not on the page (`aria-valid-attr-value`). It is now only set while the list is showing.
- Fixed: the "Use my location" and "Pick on map" chips used the theme primary color, which is 3.73:1 on the app background `#f4f0ef` (needs 4.5:1). Chip text is now `#006494` (5.71:1), and a pressed chip uses the same color as its background behind white text (6.46:1).

## 1.6.1 (2026-12-04)

Esri check (ArcGIS Maps SDK for JavaScript 5.2.0, shipped with Experience Builder 1.22).

### Fixed

- A lookup started while another one is still running cancels the older one, so a slow answer can no longer replace the newer one. Closing the widget cancels the running lookup too. A cancelled lookup shows no error.
- The zone query starts from the layer (`createQuery`), so a filter the app puts on the zone layer still applies. Cascade queries carry the same cancel signal.
- Recent searches keep the point's coordinate system. On a geocoder or map in state plane or UTM, a recent search no longer comes back as a wrong longitude/latitude. Recents saved before this release still work.
- Map moves after a lookup skip the animation when the device asks for reduced motion.
- Address search, suggestion pick, reverse geocode and address suggestions can be cancelled too. A newer search cancels the older one and leaves the spinner alone.
- The zone layer is kept between searches, so its service info is fetched once instead of on every search. It is rebuilt when the layer URL or filter changes.
- A map click with no address is labelled in latitude/longitude on maps in state plane or UTM (projected with `projectOperator`); it shows the map's x, y only if projecting fails.
- The "Address:" and "Zone:" lines in shared text come from the translation file, translated into all 39 languages.
- The "Look up location" message action label is translatable (`_action_lookUpLocation_label`, the way Esri widgets do it) and translated into all 39 languages.

### Tests

- New `tests/esri-check.test.cjs` (cancel signals for queries and geocoding, layer filter and reuse, recent points, point labels, reduced motion, translated strings in every locale, no deprecated Maps SDK patterns).
- The test loader now loads the widget's own relative imports, so `template.test.cjs` runs again; preserved-file hashes refreshed for the shared beacon and editor shims; the template module may import only the widget's own i18n helper. 89 tests pass.
- `package-lock.json` version brought in line with the manifest.

## 1.6.0 (2026-11-25)

### Added

- A "Look up location" message action. Other widgets (Search, Map, an assistant) can hand a place to Zone Lookup from their Action tab, on the "Location changes" or "Record selection changes" trigger. The lookup runs as if the person had clicked that spot, and shows the address when the sender gives one.

## 1.5.0 (2026-10-06)

### Added

- Conditional result HTML: `{{#if FIELD}}...{{else}}...{{/if}}`, including nested blocks and a Municipality/Township example. This is template syntax, not an Arcade evaluator.
- A dependency-free pure template helper shared by runtime and settings. Missing, null, empty, and whitespace-only values select the else branch; zero and false remain populated.
- Settings guidance, syntax validation, a keyboard-scrollable example, and a fixed runtime error message for invalid templates.
- A paste-ready HTML example, a partial XML example, template documentation, a validation record, and 70 Node tests.

### Changed

- Token and condition field lookup is case-insensitive when an exact field name is not present. Existing HTML escaping, UTC date formatting, metadata tokens, and cascade-template selection remain in place.
- Help text explains that the answer can vary by area. The shared help components, theme, first-run hint, beacon, default config, and compiler setup are unchanged.
- README setup now targets the supplied Experience Builder 1.21 source. Manifest author is Brian McLeer. Manifest, package, and npm lockfile root versions are synchronized.

### Fixed

- Inherited object properties are not treated as feature attributes.
- The main result announcement is atomic. Template help IDs are unique to each widget instance.
- Public release packaging excludes Visual Studio caches, node_modules, all editor shims, and source-only tests. Local editing shims remain available only in the development-source package.

## 1.4.4 (2026-09-24)

- Fixed: "TypeError: Promise.withResolvers is not a function" on older browsers (iOS/Safari before 17.4). The ArcGIS Maps SDK in Experience Builder 1.21 calls `Promise.withResolvers` when it builds layers, so the lookup failed before it could query. The widget now installs a small polyfill at load when the browser lacks it. Seen in Leaf Pickup via beacon telemetry.

## 1.4.3 (2026-09-18)

- Settings: a **Show help guide** option. Turn it off and the question-mark button and the first-run hint both disappear; the guide itself is untouched. Undefined means on, so apps configured before this release keep their help button.

## 1.4.2 (2026-09-18)

- Security: the beacon's session id now falls back to `crypto.getRandomValues` and then to a clock value instead of `Math.random`, which CodeQL flags as insecure randomness (shared beacon 1.1.1). The id only groups one page load's events; it is never a secret or a credential.
- Build: `tsconfig.json` is `jsx: react-jsx` with `jsxImportSource: @emotion/react`, matching the Experience Builder client. ts-loader reads the widget tsconfig, and the previous classic `jsx: react` setting made the settings panel and runtime fail with "Cannot convert undefined or null to object" after a full rebuild. No functional change.

## 1.4.1 (2026-09-18)

- Added: anonymous usage and error telemetry (shared beacon module; off unless the portal publishes an exb-beacon-sink table; telemetry: false in config disables it).

## 1.4.0 (2026-09-17)

- Added: in-widget help guide (Help button, searchable guide, first-run hint)
- Packaging: the Visual Studio editor shims are no longer in the release zip. `publish.ps1` strips them from a staging copy (`$ReleaseOnlyExclude`) and refuses to zip if any ambient `declare module` of react, jimu or esri survives. The shims stay in the GitHub repo; clone users delete them before building.
- Packaging: `package.json` gained the `exb-widget`, `experience-builder` and `exb` keywords used by the community `exb search` CLI.

## 1.3.0 and earlier

Prior releases: see the GitHub releases page.
