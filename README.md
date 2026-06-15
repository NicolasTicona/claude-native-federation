# Microfrontend Demo — Angular Shell + React Vite MFEs

## Tech Stack

- Angular 21 with Native Federation (esbuild)
- React 18 + Vite for standalone MFE development
- `@softarc/native-federation-esbuild` for React federation builds
- `@angular-architects/native-federation` for Angular shell
- Communication via native CustomEvents (EventBus pattern)

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for a full onboarding guide to the microfrontend setup, shell orchestration, and key implementation patterns.

```
shell/          Angular 21 host app     → port 4200
react-mfe1/     React Header MFE        → port 3001
react-mfe2/     React Dashboard MFE     → port 3002
```

## Run (open 3 terminals)

```bash
# Terminal 1 — React Header MFE (federation mode)
cd react-mfe1 && npm run dev:fed

# Terminal 2 — React Dashboard MFE (federation mode)
cd react-mfe2 && npm run dev:fed

# Terminal 3 — Angular shell
cd shell && ng serve
```

Open http://localhost:4200

## Standalone React dev (no Angular shell)

```bash
cd react-mfe1 && npm run dev   # http://localhost:3001
cd react-mfe2 && npm run dev   # http://localhost:3002
```

## How it works

1. Angular shell boots and calls `initFederation('/assets/federation.manifest.json')`
2. The manifest registers ESM import maps pointing to each MFE's `remoteEntry.json`
3. When a route activates, `loadRemoteModule()` dynamically imports the exposed module
4. Each React MFE registers a Web Component (`<react-header>`, `<react-dashboard>`)
5. Angular wrapper components render those Web Components via `[attr.x]` bindings
6. "Emit user:login event" button dispatches a `CustomEvent` that Dashboard listens to

## Why `dev:fed` instead of Vite?

`@softarc/native-federation-vite` does not exist as an npm package. The official
tooling uses `@softarc/native-federation-esbuild` for non-Angular remotes. `serve.mjs`
in each MFE runs the esbuild federation builder + Node HTTP server on the correct port.
Vite (`npm run dev`) is kept for fast standalone React iteration only.

## Common Issues

**`remoteEntry.json` 404**
→ Make sure both `npm run dev:fed` processes are running before starting the Angular shell.

**Angular `Unknown element <react-header>`**
→ `CUSTOM_ELEMENTS_SCHEMA` must be in the wrapper component's `schemas` array.

**React renders twice**
→ `react` and `react-dom` must NOT be in the Angular shell's shared config.
They are fully owned by each React MFE with `singleton: true`.
