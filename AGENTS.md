# AI Agents Guide

Instructions for AI coding assistants working on this project.

## Project Overview

Docker-based Hytale dedicated server with web admin panel. Two main components:

1. **Server Container**: Runs Hytale dedicated server (Java)
2. **Panel Container**: Node.js/TypeScript backend + Svelte 5 frontend

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Docker Host                             │
│  ┌─────────────────┐      ┌─────────────────────────────┐  │
│  │  hytale-server  │◄────►│       hytale-panel          │  │
│  │   (Java/Game)   │      │   (Node.js + Svelte 5)      │  │
│  │   Port: 5520    │      │   Ports: 3000, 5173         │  │
│  └─────────────────┘      └─────────────────────────────┘  │
│         ▲                            │                       │
│         │ /opt/hytale (volume)       │ docker.sock           │
│         └────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────┘
```

## Project Structure

```
hytale-server/
├── Dockerfile              # Server container (Java)
├── entrypoint.sh           # Server startup script
├── docker-compose.yml      # Production
├── docker-compose.dev.yml  # Development with hot-reload
└── panel/
    ├── Dockerfile          # Panel production
    ├── Dockerfile.dev      # Panel development
    ├── tsconfig.base.json  # Shared TS config
    ├── biome.json          # Shared linter config
    ├── backend/
    │   ├── src/
    │   │   ├── config/     # Environment config
    │   │   ├── middleware/ # JWT auth
    │   │   ├── routes/     # REST API
    │   │   ├── services/   # Docker, files, mods, Modtale, CurseForge, updater
    │   │   ├── socket/     # Real-time handlers
    │   │   └── server.ts   # Entry point
    │   ├── __tests__/      # Jest tests (TypeScript)
    │   ├── jest.config.ts
    │   └── tsconfig.json
    └── frontend/
        ├── src/
        │   ├── lib/
        │   │   ├── components/  # Svelte 5 components
        │   │   ├── stores/      # Svelte stores
        │   │   ├── services/    # Socket client, API
        │   │   ├── types/       # TypeScript interfaces
        │   │   └── i18n/        # Locales (en, es, uk)
        │   └── main.ts
        ├── tsconfig.json
        └── vite.config.ts
```

## Key Files

### Backend (panel/backend/src/)

| File                     | Purpose                   |
| ------------------------ | ------------------------- |
| `server.ts`              | Express app entry         |
| `config/index.ts`        | Centralized configuration |
| `services/docker.ts`     | Docker API interactions   |
| `services/files.ts`      | File manager operations   |
| `services/mods.ts`       | Mod management            |
| `services/modtale.ts`    | Modtale API client        |
| `services/curseforge.ts` | CurseForge API client     |
| `services/updater.ts`    | Server update tracking    |
| `services/sessions.ts`   | Revoked session tracking  |
| `middleware/auth.ts`     | JWT authentication        |
| `socket/handlers.ts`     | WebSocket events          |

### Frontend (panel/frontend/src/lib/)

| Path                       | Purpose                                               |
| -------------------------- | ----------------------------------------------------- |
| `components/`              | Svelte 5 UI components (`ui/` holds the primitives)   |
| `stores/`                  | Application state (auth, server, files, mods, router) |
| `services/socketClient.ts` | Socket.IO wrapper                                     |
| `services/api.ts`          | REST API calls                                        |
| `types/index.ts`           | TypeScript interfaces                                 |
| `i18n/locales/`            | Translations (JSON)                                   |

## Tech Stack

### Backend

- **Node.js 24 LTS** (Alpine, pinned `node:24.24.0-alpine3.24`)
- **Express 5** + **Socket.IO 4**
- **TypeScript 6.0** (strict mode)
- **pnpm 11** package manager (per-package settings in `pnpm-workspace.yaml`: `overrides`, `allowBuilds`)
- **Jest** + **ts-jest** for testing
- **Biome** for linting

### Frontend

- **Svelte 5** with runes
- **Vite 8** bundler + **Tailwind CSS 4** (CSS-first config via `@theme` in `src/app.css`)
- **TypeScript** strict mode
- **svelte-i18n** for translations (en, es, uk, br)
- **Biome** + **Knip** for code quality

## Coding Patterns

### Backend (TypeScript)

```typescript
// Services return consistent objects
async function doSomething(): Promise<OperationResult> {
  try {
    // logic
    return { success: true, data };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

// ESM imports with .js extension
import config from "./config/index.js";
import * as docker from "./services/docker.js";
```

### Frontend (Svelte 5 Runes)

```svelte
<script lang="ts">
  import { someStore } from '$lib/stores/example';

  // Props with $props()
  let { title, onClick }: { title: string; onClick: () => void } = $props();

  // Reactive state with $state()
  let count = $state(0);

  // Derived values with $derived()
  let doubled = $derived(count * 2);

  // Side effects with $effect()
  $effect(() => {
    console.log('Count changed:', count);
  });
</script>
```

### FORBIDDEN Svelte Patterns (deprecated)

```svelte
<!-- ❌ NEVER USE THESE -->
<script>
  export let prop;           // Use $props() instead
  $: derived = value * 2;    // Use $derived() instead
  $: { sideEffect(); }       // Use $effect() instead

  import { onMount } from 'svelte';
  onMount(() => {});         // Use $effect() instead

  import { afterUpdate } from 'svelte';
  afterUpdate(() => {});     // Use $effect() + tick() instead
</script>
```

## Common Tasks

### Adding a new Socket event

1. Add handler in `panel/backend/src/socket/handlers.ts`
2. Add TypeScript types if needed
3. Add frontend listener in `panel/frontend/src/lib/services/socketClient.ts`

### Adding a translation

1. Add key to all JSON files in `panel/frontend/src/lib/i18n/locales/`
2. Use `$_('keyName')` in Svelte components

### Adding a new store

1. Create file in `panel/frontend/src/lib/stores/`
2. Use `writable<Type>()` with TypeScript
3. Export from `panel/frontend/src/lib/stores/index.ts`

## Don'ts

- ❌ Don't use JavaScript files (TypeScript only)
- ❌ Don't use deprecated Svelte patterns (`$:`, `export let`, lifecycle hooks)
- ❌ Don't add unnecessary dependencies
- ❌ Don't create README/docs unless asked
- ❌ Don't refactor without reason
- ❌ Don't add features not requested

## Do's

- ✅ Use TypeScript everywhere
- ✅ Use Svelte 5 runes ($state, $derived, $effect, $props)
- ✅ Keep functions small and focused
- ✅ Return consistent response objects
- ✅ Use existing patterns in the codebase
- ✅ Follow the design system ("Hytale refined", dark-only):
  - Tokens: the shared `--hp-*` block at the top of `panel/frontend/src/app.css` (identical copy in `docs/.vitepress/theme/custom.css`; change both together), exposed to Tailwind via `@theme inline` (`bg-surface`, `text-fg-2`, `border-line`, `bg-accent`, `text-negative`...). The default Tailwind palette, radii, shadows and animations are disabled; no hex colours in components
  - One accent (Hytale orange): the one primary action per view, the active-tab underline, focus, typed commands and progress cells. Never on headings, borders or decoration. Red only for errors and destructive actions; offline is grey
  - Status vocabulary everywhere: Online / Offline / Starting… / Stopping… / Unknown, shown as an 8px square (`StatusSquare`/`StatusBadge`), never colour alone
  - Voxel rules: radii 0-6px only (`rounded-xs/sm/md/lg`), square status pixels, `BlockLoader` as the only loader, `SegmentedProgress` for progress, square-capped icons. No emoji, gradients, glows, glass, uppercase/tracked labels, pills, bounce or hover lift
  - Type: Unbounded for display/page titles only (≥15px, never on controls), Sofia Sans for UI (14px base, sentence case), JetBrains Mono for console and machine values (ports, versions, sizes, paths)
  - Icons: only through `lib/components/ui/Icon.svelte`, which wraps `@animateicons/vanilla` (Lucide set). Add new icons to its registry; never import the package elsewhere. Static by default; animate only as feedback (`hover`/`play` props)
  - Primitives live in `lib/components/ui/` (Button, Input, Select, Checkbox, Switch, Modal, ConfirmDialog, Menu, Tabs, Segmented, Section, Tag, InlineNotice, Toast, Skeleton). Every block renders its own loading / empty / error state; toasts only for results the user can't otherwise see
- ✅ Update translations when adding UI text
- ✅ Run `pnpm check` before committing

## Testing

```bash
cd panel/backend
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
pnpm test:coverage     # With coverage
```

### Test Files

| File                  | What it tests                              |
| --------------------- | ------------------------------------------ |
| `auth.test.ts`        | JWT generation, verification, middleware   |
| `docker.test.ts`      | Container status, exec, start/stop/restart |
| `downloader.test.ts`  | Download flow, auth detection              |
| `files.test.ts`       | Path security, file validation             |
| `routes.api.test.ts`  | Upload/download endpoints                  |
| `routes.auth.test.ts` | Login/logout/status                        |
| `config.test.ts`      | Configuration validation                   |

## Quick Commands

```bash
# Development (with hot reload)
docker compose -f docker-compose.dev.yml up --build

# Or locally:
cd panel
cd backend && pnpm install && cd ..
cd frontend && pnpm install && cd ..
pnpm dev

# Type checking
cd panel/backend && pnpm check
cd panel/frontend && pnpm check

# Linting
cd panel/backend && pnpm lint
cd panel/frontend && pnpm lint && pnpm knip

# Tests
cd panel/backend && pnpm test

# Build
docker build -t hytale-panel ./panel
```

## Environment Variables

| Variable             | Default         | Description                                            |
| -------------------- | --------------- | ------------------------------------------------------ |
| `CONTAINER_NAME`     | `hytale-server` | Target Docker container                                |
| `PANEL_PORT`         | `3000`          | Panel HTTP port                                        |
| `PANEL_USER`         | `admin`         | Auth username                                          |
| `PANEL_PASS`         | `admin`         | Auth password                                          |
| `JWT_SECRET`         | (random)        | JWT signing key                                        |
| `MODTALE_API_KEY`    | -               | Modtale API key                                        |
| `CURSEFORGE_API_KEY` | -               | CurseForge API key                                     |
| `HOST_DATA_PATH`     | -               | Host path for data (enables direct file access)        |
| `PANEL_DATA_PATH`    | `/opt/hytale-panel/data` | Panel data dir (set for local dev outside Docker) |
| `DISABLE_AUTH`       | `false`         | Disable panel auth (for SSO at proxy level)            |
| `BASE_PATH`          | -               | URL path prefix (e.g., `/panel` for domain.com/panel/) |

## ARM64 Support

- Auto-downloader is **x64 only** (skipped on ARM64)
- Server (Java) runs natively on ARM64
- Users must manually copy `HytaleServer.jar` and `Assets.zip`

## Version Source Of Truth

- `config.json` is the canonical release version used by deployment/update flows.
- `config.json.version` holds `major.minor` (e.g. `1.6`); the docker-publish workflow derives the next patch automatically from existing `v<major>.<minor>.*` git tags (first push → `v1.6.0`, next → `v1.6.1`, ...). A full `x.y.z` value pins that exact version instead.
- Bump the `major.minor` in `config.json` only for release-impacting feature changes; routine pushes to `main` self-increment the patch.
- Keep package versions aligned to the same `major.minor` when relevant (`panel/package.json`, `panel/backend/package.json`, `panel/frontend/package.json`).
