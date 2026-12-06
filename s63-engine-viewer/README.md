# S63 Engine Explorer

A standalone, mobile-friendly reference viewer for the original BMW S63B44O0 engine used in the E70 X5 M and E71 X6 M. It uses BMW's published 2009 engine photographs and cutaways.

## Features

- Multiple factory views, including exposed components and cutaways.
- Finger drag to pan, pinch to zoom, mouse-wheel zoom, and fit-to-view.
- Accessible buttons, keyboard controls, and optional full screen.
- Verified component markers positioned in natural image coordinates.
- Sharp locally hosted WebP photographs, with links to BMW's full-resolution originals.
- No accounts, analytics, cookies, remote scripts, API keys, or backend.

## Scope

This is a fixed-angle photo viewer, **not a rotatable 3D scan or service CAD model**. Display engines may have parts removed or sectioned. Markers identify visible components or explicitly named approximate locations; they do not establish an oil or coolant leak diagnosis. Hidden seals must not be represented as visible parts.

### Accurate component removal: pending source geometry

The requested ability to hide intercoolers and every major component requires a verified, component-separated model of the original S63B44O0, including the surfaces underneath removable assemblies. This photo viewer does not provide that feature. Its Labels checkbox hides identification markers only.

As of 2026-12-05, the BMW factory photograph set and ST902 technical training manual supply useful reference views, but no complete 3D assembly. The available E70/E71 marketplace model advertises external engine-bay geometry and 107 objects; its listing does not establish full underlying surfaces or engine internals. A future model must be inspected for the correct generation, actual independent component geometry, intact hidden surfaces, assembly alignment, and permission for the intended deployment before enabling removal controls.

## Run locally

Serve this directory with any static web server:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Render

This project is stored in `s63-engine-viewer/` on the `s63-engine-explorer` branch of `bbartsinn/Load-Calc-Test`. The existing default branch remains independent.

For a Render Static Site connected to that branch, use `cd s63-engine-viewer && node build.mjs` as the build command and `s63-engine-viewer/dist` as the publish directory. No dependency installation is required. The build copies only public assets and runtime files.

If this directory is moved into its own repository, use `node build.mjs` and `dist` instead.

## Data and component markers

`data.js` defines `window.S63_VIEWS`. Each view has an asset ID, label, thumbnail/view image, full-resolution photograph, original source URL, and a `parts` array. Part positions `x` and `y` are percentages of the photograph's original bounds. Each part includes `id`, `label`, `description`, and `visibility`. Images and markers share a transformed coordinate layer; marker hit targets retain a touch-friendly screen size during zooming.

`assets/sources.json` preserves source URLs. Images © BMW AG. Original media collection:

https://newsroom.bmwgroup.com/americas/bmw-m-presents-two-ultra-high-performance-sports-activity-models-the-bmw-x5-m-and-x6-m

The original inline viewer was exported using its rendering workflow before conversion into this independent static site. No ChatGPT runtime is needed.
