# Prompt: Generate ARCHITECTURE.md + architecture-deck.html

Paste this entire prompt into Claude Code at the root of any microfrontend project.

Works with any composition approach: Webpack Module Federation, Native Federation, single-spa, iframes, custom ESM loading, or any homegrown mechanism. Do not assume anything — derive everything from the actual codebase.

---

## Instructions for Claude

You are generating two artifacts for this microfrontend project:
1. `ARCHITECTURE.md` — a developer onboarding reference document
2. `architecture-deck.html` — a self-contained interactive slide deck (no build step, opens directly in a browser)

**Before writing anything**, explore the codebase thoroughly. Derive all facts from what is actually present — file contents, configs, package.json, scripts. Do not invent, assume, or borrow patterns from similar projects.

---

## Phase 1 — Codebase exploration

Use `find`, file reads, and directory listings. Read actual file contents.

### Discover project structure

- List all top-level directories. Identify which are apps (host/shell vs remotes/MFEs) and which are shared libs, tooling, or infra.
- For each app directory, read `package.json` completely: framework and version, all dependencies and devDependencies, all `scripts`, any `main`/`module`/`exports` fields.
- Identify how the apps are composed at runtime. Look for:
  - Webpack configs (`webpack.config.js`, `webpack.config.ts`) — check for `ModuleFederationPlugin`
  - Vite configs (`vite.config.ts`) — check for `@originjs/vite-plugin-federation`, `@module-federation/vite`, or custom plugins
  - Native Federation configs (`federation.config.js`, `federation.config.ts`)
  - single-spa root config (`root-config.js`, `microfrontends.js`)
  - Custom loading scripts — any file that dynamically imports or injects `<script>` tags pointing to other apps
  - Manifest or registry files (`federation.manifest.json`, `mf-manifest.json`, `importmap.json`, any JSON that maps remote names to URLs)
  - If none of the above: look for any dynamic `import()` calls that reference URLs, any `SystemJS` usage, or `<script type="module">` injections

### Per app, read:
- The composition config (whatever form it takes — webpack, vite plugin, custom)
- Main entry point (commonly `main.ts`, `main.tsx`, `index.ts`, `bootstrap.ts`, `index.js`)
- Router or routes file if present
- The files listed in `exposes` (federation) or `routes` (single-spa) or equivalent
- Any integration layer file: Web Components (`customElements.define`), Angular wrapper components with `CUSTOM_ELEMENTS_SCHEMA`, React portals rendering remote components, `defineAsyncComponent` in Vue, iframe wrappers
- Any manifest, registry, or remote URL mapping file

### Identify communication patterns:
- Search for `CustomEvent`, `dispatchEvent`, `addEventListener` — native browser events
- Search for `postMessage` — iframe or cross-origin messaging
- Search for shared state: Redux, Zustand, MobX, RxJS `Subject`, Angular services injected at root
- Search for shared npm packages or monorepo libs used by multiple apps as a communication contract
- Note what props or attributes cross the integration boundary and how

### Note shared dependency strategy:
- What packages appear in `shared` (federation), `externals` (webpack), or are loaded once from a CDN
- Which packages are excluded from sharing and why (framework conflicts, version mismatches)
- Whether any packages are loaded via CDN import maps or `<script>` tags in HTML instead of bundled

### Note non-obvious decisions:
- Version constraints or package overrides/resolutions
- Custom build scripts that work around tool limitations
- Non-standard file extensions, config formats, or monorepo workspace setups
- Any `.env` files or environment-specific remote URL configurations

---

## Phase 2 — Write ARCHITECTURE.md

Create `ARCHITECTURE.md` at the project root. Use the structure below. **Write only sections that have corresponding implementation in this codebase.** Omit any section for which you found nothing. Do not pad with generic text.

```
# [Project Name] — Microfrontend Architecture

> Onboarding guide for developers joining this project.
> For run commands and environment setup, see README.md.

## Overview

[2–3 sentences: what the project does, which app is the host, how many remotes, what framework(s) are involved, and what mechanism wires them together at runtime.]

[Mermaid flowchart. Show each app as a subgraph or node. Show the composition mechanism (manifest fetch, module load, iframe src, etc.) as labeled arrows. Show any cross-app communication flows (events, shared state, postMessage) with distinct arrow styles.]

### Apps at a glance

| App | Role | Framework | Port | Start command | Composition package/mechanism |
|-----|------|-----------|------|---------------|-------------------------------|
[One row per app. Derive every cell from package.json and the composition config.]

---

## Composition mechanism

[Describe exactly how the apps are wired together at runtime — based only on what you found.]

If federation (Webpack MF, Native Federation, vite-federation): explain the remote/host model, what remoteEntry file is produced, how the host discovers remotes, and what the shared dependency negotiation does.

If single-spa: explain the root config, how app lifecycles are registered, and how routing drives which app is active.

If custom loading: describe the mechanism step by step — what triggers the load, what URL is fetched, how the module is executed, and how the result is mounted.

If iframes: describe how src URLs are set, how sizing works, and how messages cross the frame boundary.

[Describe any manifest/registry file — its format, who reads it, and when.]

---

## Bootstrap and orchestration sequence

[Mermaid sequence diagram from first browser request to first remote component rendered. Include: initial HTML load, any init call, manifest/registry fetch if applicable, remote metadata fetch if applicable, framework boot, user navigation, remote module load, integration layer mount.]

### Step-by-step

[Numbered list. One step per discrete action. Derived from reading the actual entry point and any init/bootstrap code. Do not invent steps that are not in the code.]

### Key entry files

[For each key file: show a code snippet with the file path as a comment. Include: the composition init call (if any), the manifest/registry file contents, the lazy-load or route activation code. Quote actual code — no invented examples.]

---

## Host app

| Concern | File | What it does |
[Rows for: composition init, app bootstrap, routing, integration wrappers, host composition config, build config. Only include rows for concerns that exist.]

### How the host loads remotes

[Describe and show the code for: how a remote is requested (route activation, manual call, page load), what call triggers the load, what happens after the module arrives. Show actual code.]

### Integration layer

[Describe how the host mounts remote UI. Options include Web Components (show the custom element tag and any Angular/Vue wrapper), direct React rendering, iframe, or a custom mount function. Show the actual integration code.]

### Cross-app communication (host side)

[If the host emits events or dispatches state, show the code. If none, omit this section.]

---

## Remote MFEs

[One subsection per remote app.]

### [App name]

| Layer | File | Role |
[Rows for: UI component(s), the exposed/registered module, composition config, any custom build/serve script.]

#### Composition config

[Quote the actual config — webpack ModuleFederationPlugin options, federation.config.js, vite plugin config, single-spa registration, or whatever applies. Annotate what is exposed and what is shared.]

#### Exposed module / integration contract

[Quote or describe the file that is imported by the host. If it is a Web Component: show the class, observedAttributes, and customElements.define call. If it is a React component: show the export and how it receives props. If it is a mount function: show the signature. This is the integration contract — describe it precisely.]

#### Cross-app communication (remote side)

[If the remote listens for events or reads shared state, show the code. If none, omit.]

---

## Shared dependencies

| Dependency | Host | Remote(s) | Notes |
[Table derived from all composition configs. For each shared dep: is it shared in the host? Which remotes share it? Any version constraints, singleton flags, or eager loading? Use "✓ shared", "singleton", "not shared", "CDN" as values.]

[Explain any non-obvious exclusion. Example: why a framework package is kept out of the host's shared config even though both apps use it.]

---

## Cross-app communication

[Describe all communication patterns found. For each:
- Pattern name (CustomEvent, postMessage, shared Redux store, RxJS Subject, etc.)
- Who sends / who receives
- The event name or channel
- The payload shape
- Code for emit side and listen side]

[If no cross-app communication exists yet, say so and note where it would be wired if needed.]

---

## Build artifacts

[Table of files produced in each app's output directory after a build or federation-mode start:]

| File | Produced by | Purpose |
[Rows for: federation metadata (remoteEntry.json, etc.), import map, exposed entry chunks, shared dep bundles, main app bundle, index.html. Only include what actually exists.]

[Note which app(s) are pure hosts with no exposed modules.]

---

## Local dev workflow

[Derive startup order from actual dependencies — if the host fetches a manifest at boot, the remotes must be running first. List exact commands. Note any required env vars or .env files.]

---

## Adding a new remote

[Numbered checklist. Every step references the exact file or config field in this project. Steps vary by composition mechanism — derive them from what you found, not from a generic template.]

[Note naming invariants — any string that must match across multiple files (remote name, manifest key, route path, etc.).]

---

## Common pitfalls

| Symptom | Cause | Fix |
[Derive from: version constraints you noticed, required start order, any non-obvious config requirements, framework schema requirements, env var dependencies. Only include pitfalls that are real in this specific project.]

---

## Further reading

[List the exact packages powering the composition mechanism with npm links. Derive from package.json.
Format: `- [package-name@version](https://www.npmjs.com/package/package-name) — one-line role in this project`]
```

---

## Phase 3 — Write architecture-deck.html

Create `architecture-deck.html` at the project root. Self-contained static HTML — no build step, opens directly in any browser.

### Technical requirements
- Single `.html` file: all CSS in `<style>`, all JS in `<script>` at end of body
- Load Prism.js from `https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/` (okaidia dark theme)
  - Base: `prism.min.js`
  - Language components for whatever languages appear in code blocks (typescript, javascript, json, etc.)
- Keyboard navigation: `←` `→` arrow keys plus prev/next buttons in footer
- Progress bar at top, slide counter (e.g. "4 / 11")
- Dark mode via `@media (prefers-color-scheme: dark)` on every color declaration
- No external fonts, no JS frameworks

### HTML structure
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <!-- charset, viewport, title, Prism CSS -->
  <style>/* all styles */</style>
</head>
<body>
  <div id="deck">
    <div id="dk-hd"><!-- progress bar + counter --></div>
    <div id="sw"><!-- all slides, position:absolute, only .active shown --></div>
    <div id="dk-ft"><!-- ← prev | slide name | next → --></div>
  </div>
  <script src="prism.min.js"></script>
  <script src="prism-typescript.min.js"></script>
  <!-- other language components -->
  <script>/* navigation JS */</script>
</body>
</html>
```

### Slide layout (each `.slide`)
```
┌──────────────────────────────────────┐
│ ████████░░░░░░░░░░  4 / 11  (header) │
├──────────────────────────────────────┤
│ SECTION TAG                          │  11px, uppercase, #534AB7
│                                      │
│ Slide title                          │  22px, weight 500
│                                      │
│ [ content ]                          │
│                                      │
└──────────────────────────────────────┘
│  ← prev     Slide name     next →    │
└──────────────────────────────────────┘
```

Slides area: `height: 470px`, `position: relative`, `overflow: hidden`.
Each slide: `position: absolute; inset: 0; padding: 28px 32px; display: none; flex-direction: column; gap: 12px`.
Active slide: `display: flex`.

### Slides to generate

Derive slides from what you found in the codebase. Do not include slides for sections that have no corresponding implementation. Minimum set:

| # | Title | Content type |
|---|-------|-------------|
| 1 | Cover | Project name, one-line description, app chips (name + framework + port), package/tool badges |
| 2 | Architecture overview | Inline SVG diagram — see SVG spec below |
| 3 | Composition mechanism | 4-card grid explaining the key concepts of the tool in use |
| 4 | Boot sequence | Numbered step list (colored circles) |
| 5 | Host routing / loading pattern | Code block |
| 6 | Remote composition config | Code block |
| 7 | Integration layer | Code block (Web Component, wrapper component, mount function, etc.) |
| 8 | Shared dependencies | HTML table with badges |
| 9 | Build artifacts | HTML table |
| 10 | Cross-app communication | Two-column code (emit + listen), or single column if one-sided |
| 11 | Adding a new remote | Numbered checklist (green circles) |
| 12 | Further reading | Package cards with clickable npm links |

Adjust: add a slide if a major pattern deserves its own treatment (e.g. custom loading mechanism, multi-level routing, shared state library). Remove a slide if that section produced no content.

### Visual design

**Colors — use consistently across all slides:**
```
Host/shell:  bg #EEEDFE  text #534AB7  stroke #AFA9EC  accent #7F77DD
Remotes:     bg #E1F5EE  text #0F6E56  stroke #5DCAA5
Neutral:     bg #F1EFE8  text #444441  stroke #B4B2A9
Events/comm: stroke #D4537E  label #993556
```

**Typography:**
- Font: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- Code font: `"SF Mono", "Fira Code", "Cascadia Code", monospace`
- Section tag: 11px, uppercase, letter-spacing 0.08em, `#534AB7`
- Slide title: 22px, weight 500
- Body: 13–14px, line-height 1.6
- Code: 11.5px, line-height 1.55

**Components:**
- App chip: flex row, dot (8px circle in app color) + name (13px 500) + port/tech (11px muted), padded, subtle border
- Package badge: small pill, color-coded by role (host package = purple tint, remote package = green tint)
- Concept card: `background: rgba(0,0,0,0.03)`, 0.5px border, border-radius 8px, h3 13px 500 + p 12px muted
- Step list: colored circle (21px, `#EEEDFE` bg, `#534AB7` text) + body text 13px
- Checklist item: colored circle (19px, `#E1F5EE` bg, `#0F6E56` text) + body text 13px
- Info box: `border-left: 2.5px solid #7F77DD`, `border-radius: 0`, subtle background, 12px text
- Table: `border-collapse: collapse`, 0.5px row separators, 12px text
- Badge yes: `background: #E1F5EE; color: #0F6E56`
- Badge no: `background: #F1EFE8; color: #5F5E5A`

**Dark mode** — every hardcoded color needs a dark-mode counterpart:
```css
@media (prefers-color-scheme: dark) {
  body { background: #1a1a18; }
  #deck { background: #242422; border-color: rgba(255,255,255,0.1); }
  .stitle { color: #f0f0ee; }
  /* etc. for every color declaration */
}
```

### SVG architecture diagram (slide 2)

Draw inline SVG. Do not use mermaid.js.

Rules:
- Host app box: top center, `fill="#EEEDFE" stroke="#AFA9EC"`
- If a manifest/registry file exists: intermediate box, `fill="#F1EFE8" stroke="#B4B2A9"`
- Remote app boxes: bottom row, evenly spaced, `fill="#E1F5EE" stroke="#5DCAA5"`
- Composition arrows (host → manifest → remotes): dashed, `stroke="#AFA9EC"`, arrowhead polygons
- Communication arrows (cross-app events): dashed, `stroke="#D4537E"`, labeled
- All SVG text: `font-family="sans-serif"`, no `<style>` blocks inside SVG
- Legend at bottom: small dashed line samples + labels
- `viewBox` sized to content, `style="width:100%;height:auto"`

### JavaScript

```javascript
const TITLES = [/* one string per slide, matching order in HTML */];
const slides = document.querySelectorAll('.slide');
const N = slides.length;
let cur = 0;

function go(n) {
  slides[cur].classList.remove('active');
  cur = Math.max(0, Math.min(N - 1, n));
  slides[cur].classList.add('active');
  document.getElementById('ctr').textContent = (cur + 1) + ' / ' + N;
  document.getElementById('prog-fill').style.width = ((cur + 1) / N * 100) + '%';
  document.getElementById('sname').textContent = TITLES[cur];
  document.getElementById('btn-prev').disabled = cur === 0;
  document.getElementById('btn-next').disabled = cur === N - 1;
  if (window.Prism) Prism.highlightAll();
}

function mv(d) { go(cur + d); }

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') mv(1);
  if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   mv(-1);
});

if (window.Prism) Prism.highlightAll();
```

Initial progress fill width = `(1 / N * 100) + '%'` where N is the total slide count.

---

## Output checklist

Before finishing, verify:
- [ ] `ARCHITECTURE.md` — every code snippet is quoted from actual files in this project
- [ ] `ARCHITECTURE.md` — all package names, versions, ports, file paths are accurate
- [ ] `ARCHITECTURE.md` — no section uses generic placeholder text; omit sections with no implementation
- [ ] `architecture-deck.html` — opens in browser with no console errors
- [ ] `architecture-deck.html` — slide count in HTML matches `TITLES` array length matches initial counter
- [ ] `architecture-deck.html` — Prism highlights code on first load and after each slide change
- [ ] `architecture-deck.html` — SVG diagram reflects the actual app count and composition topology
- [ ] `architecture-deck.html` — package names and links on further reading slide match actual `package.json`
- [ ] Both files are at the project root
