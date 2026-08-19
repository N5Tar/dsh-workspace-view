<p align="center">
  <img src="./assets/dsh-workspace-view-logo.png" width="180" alt="dsh-workspace-view logo">
</p>

<h1 align="center">dsh-workspace-view</h1>

<p align="center"><a href="./README.md">简体中文</a> · <strong>English</strong></p>

`dsh-workspace-view` is a workspace file browser plugin for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI. It provides a full-height file-tree drawer on the right side of the page for browsing the workspace owned by the current Session.

## Features

- Full-height file drawer on the right edge of the Web GUI
- Automatic workspace switching with the current Session
- Lazy, one-level-at-a-time directory loading
- Directories-first, natural name sorting
- Expandable and collapsible folders
- Manual refresh
- Hidden-file visibility toggle
- Compact edge handle when the drawer is collapsed
- Preserved tree state while the drawer is closed
- English and Simplified Chinese localization
- DSH theme-token integration
- Loading, empty, unavailable, truncated, and error states
- Session-bound workspace confinement on the Host
- Per-scan and aggregate Host resource limits

## Requirements

- A Node.js version supported by DeepSeek Harness
- pnpm
- A DeepSeek Harness installation in which to install and run the plugin

The plugin itself uses published dependency versions for installation, testing, and builds. Its repository does not need to be adjacent to a DeepSeek Harness source checkout.

## Architecture

The plugin follows the DSH Cordis plugin model and consists of Host and Client halves.

### Host

The Host plugin injects:

- `webServer`, used to register the read-only directory-listing endpoint;
- `sessions`, used to obtain the authoritative workspace path for a Session.

The Client cannot choose an arbitrary workspace root. For every directory request, the Host:

1. resolves the Session id through the Host Session Store;
2. obtains the authoritative Session `cwd`;
3. resolves the workspace and requested directory with `realpath`;
4. verifies that the requested directory remains under the workspace root;
5. revalidates the real path after opening the directory;
6. limits scanned entries, returned entries, and concurrent scans;
7. stops scanning when the HTTP client aborts the request;
8. returns stable public errors instead of native filesystem details.

### Client

The Client registers into the additive `shell.overlay` Slot and renders the file drawer at the far-right edge of the application frame. It does not register or replace:

- `sidebar`;
- `sidebar.workspaces`;
- `sidebar.settings`.

The plugin therefore leaves the built-in workspace, Session, and settings UI intact. The current Session and workspace come from the standard `useSessions` Slot property. Folder contents are loaded only when a folder is expanded, and superseded requests are aborted.

## Installation

### Install into the Web Profile

Install dependencies and build the package:

```sh
cd /path/to/dsh-workspace-view
pnpm install
pnpm run build
```

Install the local package into the DSH Web Profile:

```sh
cd /path/to/deepseek-harness
pnpm dsh plugin --profile web add /path/to/dsh-workspace-view
```

Inspect the resolved configuration:

```sh
pnpm dsh --profile web --dump-config
```

Start the Web GUI:

```sh
pnpm dsh web
```

The default address is:

```text
http://127.0.0.1:3080
```

If DSH Web is already running, restart the existing process so that it loads the new Host plugin, Client manifest, and bundle revision.

### Remove the plugin

```sh
cd /path/to/deepseek-harness
pnpm dsh plugin --profile web remove dsh-workspace-view
```

## Local Development

### Temporary Patch mode

To test without modifying the Web Profile, link the package into the Harness dependency-resolution directory and start DSH with the plugin Patch:

```sh
cd /path/to/deepseek-harness
mkdir -p node_modules
ln -sfn /path/to/dsh-workspace-view node_modules/dsh-workspace-view
pnpm dsh web --patch /path/to/dsh-workspace-view/cordis.patch.yml
```

### Commands

```sh
# Install dependencies
pnpm install

# Type-check the source
pnpm run typecheck

# Run Host and Client regression tests
pnpm test

# Build Host and Client artifacts
pnpm run build

# Verify that committed lib artifacts match the source
pnpm run check:dist

# Inspect publishable package contents; prepack rebuilds first
pnpm pack --dry-run
```

### Reload behavior

This repository is an external plugin and is not automatically included in the Harness workspace scanned by `pnpm run dev:web`.

- After Client changes, run `pnpm run build`. The reliable activation path is to restart the active DSH Web process and then refresh the page.
- Automatic update is available only when a verified watcher is rebuilding this plugin and its HMR receiver is connected to the same DSH process.
- Host changes, configuration changes, and `dsh.client` metadata changes always require a DSH Web restart.
- Starting a separate Vite server does not recompute the active DSH process's Client manifest and does not update the GUI already running at `127.0.0.1:3080`.

## Configuration

The bundled configuration is defined in `cordis.patch.yml`:

```yaml
- insert:
    - id: workspace-view
      name: dsh-workspace-view
      config:
        maxEntries: 500
        maxScannedEntries: 10000
        maxConcurrentScans: 8
        ignoredNames:
          - .git
          - node_modules
```

| Option | Type | Default | Range | Description |
| --- | --- | --- | --- | --- |
| `maxEntries` | `number` | `500` | `1`–`5000` | Maximum entries returned to the Client for one directory level |
| `maxScannedEntries` | `number` | `10000` | `1`–`50000` | Maximum directory entries inspected by one Host scan |
| `maxConcurrentScans` | `number` | `8` | `1`–`64` | Maximum simultaneous Host scans; excess requests receive HTTP 429 |
| `ignoredNames` | `string[]` | `['.git', 'node_modules']` | — | File or directory names omitted completely by the Host |

`ignoredNames` differs from the hidden-file toggle:

- names matched by `ignoredNames` are never returned by the Host;
- other dotfiles are returned but hidden in the UI by default.

When a scan or returned result exceeds its configured limit, the drawer displays a truncation notice at the affected directory level.

## Security Model

The plugin exposes read-only directory listings. It does not write, delete, rename, open, execute, or preview files.

Security properties:

- the workspace root is selected by the Host Session Store;
- the Client cannot provide a workspace root;
- normal paths and statically resolved symlinks must resolve below the workspace root;
- the opened directory is revalidated before enumeration;
- per-request and concurrent resource limits are enforced;
- aborted HTTP requests stop their associated scan;
- native filesystem errors are not exposed to the browser;
- Client responses are validated before entering React state.

### Local path-race boundary

Node.js does not currently expose a portable `openat`-style directory capability suitable for atomically validating and enumerating the same path lookup on all supported platforms. Post-open revalidation reduces the race window, but this plugin must not be treated as a strong sandbox when an untrusted local process can concurrently rename or replace directories inside the workspace.

## Project Structure

```text
.
├── assets/
│   └── dsh-workspace-view-logo.png       # Repository logo
├── cordis.patch.yml
├── package.json
├── README.md                             # Simplified Chinese documentation
├── README_en.md                          # English documentation
├── src/
│   ├── index.ts                          # Host plugin and directory endpoint
│   └── client/
│       ├── index.ts                      # Client Slot registration
│       ├── controller.ts                 # Drawer state controller
│       ├── locales.ts                    # English and Chinese dictionaries
│       ├── WorkspaceFiles.tsx            # Drawer and lazy file tree
│       └── WorkspaceFiles.module.css     # Component styles
├── tests/
│   ├── client.spec.tsx                   # Request, state, focus, and response tests
│   └── host.spec.ts                      # Route, sorting, limit, and boundary tests
├── .github/workflows/ci.yml              # Types, tests, build, and package checks
├── LICENSE
├── tsconfig.json
└── tsdown.config.ts
```

Build artifacts are emitted to `lib/`. The package declares its bundled Cordis Patch through `dsh.bundle.patch` and its Web Client dependency graph through `dsh.client`.

## Known Limitations

- The current version browses the file tree but does not preview file contents.
- Filesystem changes require a manual refresh.
- Large directories may show only a configured subset of entries.
- The drawer is implemented through `shell.overlay`; it overlays the far-right portion of the frame rather than participating in the core column solver.
- Strong isolation against a hostile local process concurrently rewriting workspace paths requires a future atomic Host filesystem capability.
- External-plugin development does not provide the full automatic rebuild behavior of an in-workspace Harness package.

## License

[MIT](./LICENSE)
