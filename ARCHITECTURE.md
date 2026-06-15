# Microfrontend Architecture — Onboarding Guide

This document explains how the microfrontend architecture in this repository works. It is aimed at developers joining the project who may not have prior experience with [Native Federation](https://www.npmjs.com/package/@angular-architects/native-federation). For run commands and troubleshooting, see [README.md](README.md).

## Overview

This project composes a single-page application from three independently deployable apps: an **Angular 21 shell** (host) and two **React 18 microfrontends** (remotes). They are wired together with **Native Federation** — a standards-based approach that uses native ESM import maps and `remoteEntry.json` metadata, not Webpack Module Federation containers.

The integration boundary between Angular and React is **Web Components**. Each React MFE registers a custom element (`<react-header>`, `<react-dashboard>`). The shell loads the remote module at route activation time, then mounts a thin Angular wrapper that renders that custom element in its template.

```mermaid
flowchart TB
  subgraph shellApp ["shell :4200"]
    mainTs["main.ts initFederation"]
    router["Angular Router"]
    wrappers["Wrapper Components"]
  end
  subgraph mfe1 ["react-mfe1 :3001"]
    headerEl["HeaderElement → react-header"]
  end
  subgraph mfe2 ["react-mfe2 :3002"]
    dashEl["DashboardElement → react-dashboard"]
  end
  manifest["federation.manifest.json"]
  mainTs --> manifest
  manifest --> mfe1
  manifest --> mfe2
  router -->|"loadRemoteModule"| mfe1
  router -->|"loadRemoteModule"| mfe2
  wrappers --> headerEl
  wrappers --> dashEl
  shellApp -->|"CustomEvent mfe:user:login"| mfe2
```

### Apps at a glance

| App | Role | Port | Dev command | Federation package |
|-----|------|------|-------------|-------------------|
| `shell/` | Angular host / orchestrator | 4200 | `ng serve` | `@angular-architects/native-federation` |
| `react-mfe1/` | React Header remote | 3001 | `npm run dev:fed` | `@softarc/native-federation-esbuild` |
| `react-mfe2/` | React Dashboard remote | 3002 | `npm run dev:fed` | `@softarc/native-federation-esbuild` |

Each React MFE also supports standalone Vite dev (`npm run dev`) for fast UI iteration without the shell. That mode does not produce federation artifacts and cannot be loaded by the shell.

---

## Native Federation vs classic Module Federation

Classic Webpack Module Federation relies on a runtime container (`remoteEntry.js`) that coordinates shared scope and lazy loading. Native Federation takes a different approach:

- **Standard ESM** — modules are loaded with native `import()`. The shell polyfills import map support via `es-module-shims` (configured in `shell/angular.json` polyfills).
- **Import maps** — each app emits an `importmap.json` that maps bare specifiers (e.g. `@angular/core`, `react`) to hashed bundle URLs.
- **Remote metadata** — each app emits a `remoteEntry.json` describing its name, shared dependencies, and exposed modules.
- **Runtime discovery** — the shell fetches a manifest at startup listing remote URLs. Remotes are not hard-coded in the shell build config.

This means you can point the shell at different remote URLs per environment (dev, staging, prod) by changing `federation.manifest.json` without rebuilding the shell.

---

## Bootstrap and orchestration sequence

When a user opens the shell, federation initializes before Angular boots. Remote modules load lazily when the user navigates to an MFE route.

```mermaid
sequenceDiagram
  participant Browser
  participant Shell as shell/main.ts
  participant Manifest as federation.manifest.json
  participant Remote as reactMfe remoteEntry.json

  Browser->>Shell: initFederation
  Shell->>Manifest: fetch remote URLs
  Shell->>Remote: fetch each remoteEntry.json
  Shell->>Browser: inject merged import map
  Shell->>Shell: import bootstrap.ts
  Note over Shell: User navigates to /header
  Shell->>Remote: loadRemoteModule reactMfe1 ./HeaderElement
  Remote-->>Shell: HeaderElement.js registers react-header
  Shell->>Shell: mount HeaderWrapper
```

### Step-by-step

1. **Browser loads** `shell/src/index.html` and the shell bundle.
2. **`main.ts` runs** — calls `initFederation('/assets/federation.manifest.json')` before Angular starts.
3. **Manifest is fetched** — lists each remote name and the URL to its `remoteEntry.json`.
4. **Import maps are merged** — the runtime fetches the shell's own `remoteEntry.json`, then each remote's, and injects a combined import map into the DOM.
5. **Angular boots** — `main.ts` dynamically imports `bootstrap.ts`, which calls `bootstrapApplication(App, appConfig)`.
6. **Router renders** — the shell nav and `<router-outlet>` appear. The home route loads a local Angular component.
7. **User navigates to an MFE route** — `loadRemoteModule()` resolves and imports the exposed module via the merged import map.
8. **Web Component registers** — importing `./HeaderElement` or `./DashboardElement` runs `customElements.define(...)`.
9. **Wrapper mounts** — an Angular wrapper component renders the custom element in its template.

### Key entry files

**Federation gate** — Angular does not boot until federation is ready:

```1:6:shell/src/main.ts
import { initFederation } from '@angular-architects/native-federation';

initFederation('/assets/federation.manifest.json')
  .catch(err => console.error(err))
  .then(_ => import('./bootstrap'))
  .catch(err => console.error(err));
```

**Runtime remote registry** — the single source of truth for remote URLs:

```1:4:shell/public/assets/federation.manifest.json
{
  "reactMfe1": "http://localhost:3001/remoteEntry.json",
  "reactMfe2": "http://localhost:3002/remoteEntry.json"
}
```

The remote name keys (`reactMfe1`, `reactMfe2`) must match the `name` field in each remote's `federation.config.js` and the first argument to `loadRemoteModule()`.

---

## Shell app — key implementations

The shell is responsible for federation initialization, application chrome, routing, and bridging Angular templates to React Web Components.

| Concern | File | What it does |
|---------|------|--------------|
| Federation init | `shell/src/main.ts` | Loads manifest, merges import maps, then boots Angular |
| Angular bootstrap | `shell/src/bootstrap.ts` | Standard `bootstrapApplication(App, appConfig)` |
| Shell chrome + EventBus | `shell/src/app/app.ts` | Nav bar, `<router-outlet>`, dispatches cross-MFE events |
| Route → remote mapping | `shell/src/app/app.routes.ts` | Lazy `loadRemoteModule()` per MFE route |
| Web Component bridge | `shell/src/app/header-wrapper/`, `dashboard-wrapper/` | Thin Angular wrappers with `CUSTOM_ELEMENTS_SCHEMA` |
| Host build config | `shell/federation.config.js` | `name: 'shell'`, empty `remotes`, shares Angular/RxJS |
| Build integration | `shell/angular.json` | Uses `@angular-architects/native-federation:build` builder |

### Route orchestration pattern

Every MFE route follows a two-step lazy load. First, federation fetches and executes the remote module (which registers the Web Component as a side effect). Then, Angular loads a local wrapper component that renders the custom element.

```4:23:shell/src/app/app.routes.ts
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home').then(m => m.Home),
    pathMatch: 'full',
  },
  {
    path: 'header',
    loadComponent: () =>
      loadRemoteModule('reactMfe1', './HeaderElement')
        .then(() => import('./header-wrapper/header-wrapper'))
        .then(m => m.HeaderWrapper),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      loadRemoteModule('reactMfe2', './DashboardElement')
        .then(() => import('./dashboard-wrapper/dashboard-wrapper'))
        .then(m => m.DashboardWrapper),
  },
  { path: '**', redirectTo: '' },
];
```

The remote module is never used as an Angular component directly. The wrapper is always a separate, shell-owned Angular component.

### Why `remotes: {}` in the shell config

The shell's `federation.config.js` intentionally leaves remotes empty:

```3:10:shell/federation.config.js
module.exports = withNativeFederation({
  name: 'shell',

  remotes: {},

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },
```

Remotes are discovered at runtime via `federation.manifest.json`, not baked into the build. This allows the same shell build to target different remote URLs per environment.

### Angular wrapper components

Wrappers tell Angular to accept unknown HTML tags and pass data as attributes:

```3:17:shell/src/app/header-wrapper/header-wrapper.ts
@Component({
  selector: 'app-header-wrapper',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <react-header
      [attr.username]="username"
      [attr.theme]="theme">
    </react-header>
  `,
})
export class HeaderWrapper {
  @Input() username = 'Angular User';
  @Input() theme: 'light' | 'dark' = 'light';
}
```

`CUSTOM_ELEMENTS_SCHEMA` is required on the wrapper — without it, Angular will reject `<react-header>` as an unknown element. Props cross the framework boundary as **HTML attributes** (`[attr.username]`), not as Angular inputs on the React side.

### Shell chrome and EventBus

The root `App` component owns navigation and a demo event bus button:

```25:33:shell/src/app/app.ts
export class App {
  emitLogin() {
    window.dispatchEvent(
      new CustomEvent('mfe:user:login', {
        detail: { id: 42, name: 'Alice' },
        bubbles: true,
      })
    );
  }
}
```

---

## React MFEs — key implementations

Each React remote follows the same layered structure. `react-mfe1` (Header) is the primary example; `react-mfe2` (Dashboard) mirrors it.

| Layer | File | Role |
|-------|------|------|
| React UI | `src/Header.tsx` / `src/Dashboard.tsx` | Pure React components — no federation or Web Component code |
| Federation expose | `src/HeaderElement.tsx` / `src/DashboardElement.tsx` | Web Component wrapper + `customElements.define` |
| Build config | `federation.config.js` | Remote name, exposed modules, React shared deps |
| Dev server | `serve.mjs` | esbuild federation builder + CORS-enabled HTTP server |
| Standalone dev | `vite.config.ts` + `npm run dev` | Fast iteration without federation (not usable by shell) |

### Remote federation config

Each remote declares what it exposes and which dependencies it shares:

```3:16:react-mfe1/federation.config.js
export default withNativeFederation({
  name: "reactMfe1",

  exposes: {
    "./HeaderElement": { file: "./src/HeaderElement.tsx" },
  },

  shared: {
    ...share({
      react: { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
      "react-dom": { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
      "react-dom/client": { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
    }),
  },
```

The expose key (`./HeaderElement`) is the second argument to `loadRemoteModule()` in the shell routes.

### Web Component bridge

The exposed module wraps React in a `HTMLElement` subclass. Importing the module registers the custom element as a side effect:

```5:43:react-mfe1/src/HeaderElement.tsx
class HeaderElement extends HTMLElement {
  private _root: ReturnType<typeof ReactDOM.createRoot> | null = null;

  static get observedAttributes() {
    return ["username", "theme"];
  }

  connectedCallback() {
    const mount = document.createElement("div");
    this.appendChild(mount);
    this._root = ReactDOM.createRoot(mount);
    this._render();
  }
  // attributeChangedCallback re-renders on attr changes
  // disconnectedCallback unmounts the React root
}

if (!customElements.get("react-header")) {
  customElements.define("react-header", HeaderElement);
}

export { HeaderElement };
```

Key patterns:
- **`observedAttributes`** — declares which HTML attributes trigger re-renders (maps to shell `[attr.*]` bindings).
- **`connectedCallback` / `disconnectedCallback`** — manage the React root lifecycle (mount on attach, unmount on detach).
- **Guarded registration** — `if (!customElements.get(...))` prevents double-registration if the module is imported more than once.

The Dashboard remote follows the same pattern but takes no attributes — it listens for browser events instead.

### Federation dev server

React remotes use `@softarc/native-federation-esbuild` (not Vite) for federation builds. `serve.mjs` runs the esbuild builder and serves `dist/` with CORS headers so the shell on `:4200` can fetch `remoteEntry.json` and exposed chunks from `:3001` / `:3002`.

---

## Shared dependencies strategy

Shared dependency configuration is a critical architectural decision in mixed-framework setups.

| Dependency | Shared in shell? | Shared in React MFEs? | Notes |
|------------|-----------------|----------------------|-------|
| `@angular/*`, `rxjs`, `tslib` | Yes (`shareAll`, singleton) | No | Shell-only; Angular ecosystem |
| `react`, `react-dom`, `react-dom/client` | **No** | Yes (singleton per remote) | Each React MFE owns its own React copy |

**Why React is excluded from the shell:** If React were in the shell's shared config, the import map would try to deduplicate React across Angular and React apps. This causes double-mount issues and version conflicts when mixing frameworks. Each React MFE bundles and serves its own React with `singleton: true` within that remote only.

Within a single React remote, `singleton: true` ensures one React instance even if multiple exposed modules import it.

---

## Cross-MFE communication (EventBus)

MFEs in this demo communicate via native browser events, not federation shared modules or a custom npm package. Both the shell and remotes run in the same browser context, so `window.dispatchEvent` / `window.addEventListener` work out of the box.

**Shell emits** (`shell/src/app/app.ts`):

```typescript
window.dispatchEvent(
  new CustomEvent('mfe:user:login', { detail: { id: 42, name: 'Alice' }, bubbles: true })
);
```

**Dashboard listens** (`react-mfe2/src/Dashboard.tsx`):

```typescript
useEffect(() => {
  const handler = (e: Event) => setUser((e as CustomEvent<User>).detail);
  window.addEventListener('mfe:user:login', handler);
  return () => window.removeEventListener('mfe:user:login', handler);
}, []);
```

Navigate to `/dashboard`, then click "Emit user:login event" in the shell nav to see the event flow. This pattern is intentionally simple for the demo; production systems might use a typed event bus library or a shared contract package.

---

## Build artifacts reference

After a federation build (or during `dev:fed`), each app's `dist/` folder contains:

| File | Purpose |
|------|---------|
| `remoteEntry.json` | Federation metadata: app name, shared dependency list, exposed module keys and output filenames |
| `importmap.json` | Maps bare module specifiers to hashed bundle URLs |
| `HeaderElement.js` / `DashboardElement.js` | Exposed entry chunks — executing them registers the Web Component |
| `react.*.js`, `react_dom.*.js` | Per-remote shared React bundles |

The shell's `remoteEntry.json` has an empty `exposes` array — it is a pure host. Only remotes expose modules.

---

## Local dev workflow

See [README.md](README.md) for full terminal commands. The order matters:

1. Start both React MFEs with `npm run dev:fed` (ports 3001 and 3002).
2. Start the Angular shell with `ng serve` (port 4200).
3. Open http://localhost:4200.

**Why `dev:fed` instead of Vite?** `@softarc/native-federation-vite` does not exist as an npm package. The official tooling for non-Angular remotes is `@softarc/native-federation-esbuild`. Each MFE's `serve.mjs` runs this builder and serves the output. Vite (`npm run dev`) is kept for standalone React development only.

If the shell starts before the remotes, `remoteEntry.json` fetches will 404 and MFE routes will fail.

---

## Adding a new MFE

Follow this checklist when introducing another remote:

1. **Create the remote app** with a `federation.config.js` defining `name`, `exposes`, and `shared` dependencies.
2. **Wrap the UI in a Web Component** — create an `*Element.tsx` that calls `customElements.define(...)` and expose it in `federation.config.js`.
3. **Add a dev server** — copy `serve.mjs` from an existing MFE, update the port, and add `"dev:fed"` to `package.json`.
4. **Register in the manifest** — add an entry to `shell/public/assets/federation.manifest.json` pointing to the remote's `remoteEntry.json` URL.
5. **Add a shell route** — in `shell/src/app/app.routes.ts`, use `loadRemoteModule('<remoteName>', './ExposedModule')` followed by a wrapper import.
6. **Create an Angular wrapper** — standalone component with `CUSTOM_ELEMENTS_SCHEMA` that renders the custom element tag.

The remote `name` in step 1, the manifest key in step 4, and the first argument to `loadRemoteModule()` in step 5 must all match.

---

## Common pitfalls

| Symptom | Cause | Fix |
|---------|-------|-----|
| `remoteEntry.json` 404 in network tab | React MFEs not running in federation mode | Start `npm run dev:fed` in both remotes before the shell |
| Angular error: unknown element `<react-header>` | Missing schema on wrapper | Add `CUSTOM_ELEMENTS_SCHEMA` to the wrapper component's `schemas` array |
| React component renders twice | React shared in shell config | Remove `react` / `react-dom` from the shell's `federation.config.js` shared section |
| MFE route loads but props don't update | Attributes not observed | Add attribute names to `observedAttributes` in the Web Component and use `[attr.*]` bindings in the wrapper |
| `loadRemoteModule` fails with unknown remote | Name mismatch | Ensure manifest key, remote `name`, and `loadRemoteModule()` first arg are identical |

---

## Further reading

- [README.md](README.md) — run commands, standalone dev, troubleshooting
- [@angular-architects/native-federation](https://www.npmjs.com/package/@angular-architects/native-federation) — Angular shell integration
- [@softarc/native-federation-esbuild](https://www.npmjs.com/package/@softarc/native-federation-esbuild) — React/non-Angular remote builds
