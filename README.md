# DocsAfterDark Home

A GPLv3 fork of Raymond Wang's [DocsAfterDark](https://github.com/waymondrang/DocsAfterDark) that adds theming for the desktop Google Docs homepage.

## Homepage

The same popup sets Off, Dark Normal, Dark Midnight, Light Normal, and the accent for the editor and homepage. Off restores the native homepage. The homepage stylesheet covers search, grid and list views, templates, Docs menus and dialogs, and the file picker shell. Document thumbnails, template previews, and branded icons retain their native colors. Windows High Contrast and other forced-colors modes take precedence over the homepage theme.

The theme applies on desktop `docs.google.com/document/`, including account-prefixed landing pages. Embedded Google surfaces such as the file picker's contents render their native styles. Google can change homepage selectors without notice. The editor quick toggle, page background, inversion, and border options apply to documents.

## Features

- Modern, sleek dark mode
    - Normal and midnight variants
- Vibrant light mode
- Customizable accent color
- Adjustable document background (unstable on Chromium browsers)
- Colorful and grayscale document invert (may affect images)
- Toggleable document border
- Accessible settings popup
- Quick toggle button (removable)
- Non-destructive

### Quick toggle button

If enabled, click the button in the bottom-left corner of the screen to instantly enable/disable the extension for the current document.

Pressing this button will only temporarily enable/disable the extension; to properly turn the extension off, use the settings popup. You can hide this toggle button in the settings popup as well.

## Installation

1. Download and extract the Chrome ZIP from [GitHub Releases](https://github.com/yiqwill/docsafterdark/releases).
2. Open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.

Disable other Docs dark-mode extensions while using this fork. Chrome keeps settings separately for this installation. [Chrome unpacked installation guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-an-unpacked-extension)

## Development

### Prerequisites

- Node.js 24
- npm
- `jq` and `zip` for packaging
- Firefox (optional, for hot-reload testing)

### Setup

**Install dependencies**

```sh
npm ci
```

### Running

**Build and watch**

```sh
npm run dev
```

Changes to `src/` will automatically rebuild to `build/`. Changes to `webpack.config.cjs` require restarting the dev script.

**Firefox with hot-reload**

```sh
npm run firefox
```

Launches a temporary Firefox instance with the extension installed. The extension automatically reloads when files in `build/` change.

> **Note:** The Firefox profile is temporary and will not persist logins (e.g. docs.google.com) between sessions.

### Testing

**Check formatting and lint**

```sh
npm run check
```

This is also run in the continuous integration GitHub Actions workflow.

After building, run `node --test tests/home.test.mjs` to verify homepage routing, settings changes during startup, Off restoration, and restoration from the back-forward cache.

> [!IMPORTANT]
> Pull requests must pass these checks before being merged!

### Building

**Build and package**

```sh
npm run build
```

This calls `build.sh` which creates optimized bundles of CSS and JavaScript, then packages those files in a `.zip` file within `release/`.

The version of the extension is set by the top level `package.json`, which is copied to the extension's `manifest.json` during the build process.

## Upstream and fork changes

On December 2, 2026, this fork added the Docs homepage theme, regression fixtures, fork branding and release links, and a copy of the GPLv3 license in the ZIP. The base is upstream `main` at [`470aa217fe537dc7b91dfb4721a67fd1c699dab4`](https://github.com/waymondrang/DocsAfterDark/commit/470aa217fe537dc7b91dfb4721a67fd1c699dab4). That commit preserves the current build and docs updates following `v2.0.4`. Thanks to Brendan LeVoy for homepage selector leads in [`8b6c568`](https://github.com/brendevr/docsindark/commit/8b6c568a75708a4abbed06aa28ae6fc4dc3f7758) and [`a3b2c8a`](https://github.com/brendevr/docsindark/commit/a3b2c8a4b831a643dfce073da644757ecb9dc579).

To sync, fetch `upstream/main` and integrate it in a branch from this fork's `main`. Check for changes in content-script registration, saved settings, and palette definitions. Run the build and regression test from a clean checkout. Before publishing, load the extracted ZIP in an isolated Chrome profile and check the signed-in homepage, picker shell, thumbnails, and representative editable, view-only, and published Docs. Release tags contain the corresponding source and build scripts.

## Versions and tag names

The **version** must follow the structure: `<MAJOR VER>.<MINOR VER>.<PATCH VER>`.

The **tag name** for a release must follow the structure: `v<VERSION>`.

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

This project is open-source and available under the [GNU GPLv3 License](LICENSE).
