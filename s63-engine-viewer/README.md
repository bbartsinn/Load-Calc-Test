# S63 Engine Explorer

A mobile-friendly 360° reference-based reconstruction of the original BMW S63 engine layout, accompanied by BMW factory photographs and cutaways.

## Interactive 3D view

The default page (`index.html`) renders real three-dimensional geometry with locally hosted Three.js. A one-finger drag or left mouse drag continuously orbits the engine. There are no horizontal rotation limits; the camera can also look down from above or up from underneath. Two fingers pan and pinch to zoom. The mouse wheel zooms and right mouse drag pans.

The viewer provides front, rear, left, right, top and bottom presets; reset and zoom buttons; keyboard controls; component identification by tapping visible geometry; highlight, focus, hide and isolate actions; and visibility switches for the major component groups. A persistent notice identifies the model as a reference-based reconstruction with approximate geometry. A WebGL failure offers the photo viewer instead.

### Model scope

`engine-model.js` is an architectural reconstruction made from geometric primitives using the original S63 factory references. It is **not factory CAD, a scan, dimensionally verified repair geometry, or a complete technical model**. Shapes, component placement details, clearances, ports, hose routing and hidden internals are approximate or illustrative. Component labels explain the represented part; they do not prove that its modeled surfaces match an actual engine. Head-gasket geometry in the 3D model is illustrative.

The model helps orient the viewer around major engine assemblies. It cannot establish a leak diagnosis, prove access clearances or replace a repair procedure.

### Model contract and axes

`buildEngine(THREE)` exports `{root, parts}`. Each part has `id`, `name`, `description`, `category`, `group` and `approximate` metadata. The runtime maps independent part groups to visibility controls and mesh selection.

- +Y points up.
- +Z is the engine front, with belts, pulleys and charge-air coolers.
- −Z is the rear/flywheel side.
- X spans the two cylinder banks; the crankshaft runs along Z.

The 3D runtime is `viewer3d.js`; its independent stylesheet is `viewer3d.css`. `vendor/` contains Three.js 0.187.0 and matching OrbitControls/RoomEnvironment modules, along with the MIT license. The Three core module is locally bundled and minified. No runtime CDN, accounts, analytics, cookies, API keys or backend are required.

## Factory photo reference

`photos.html` preserves nine original BMW factory photographs and cutaways with pinch/drag zoom and 54 verified part markers. These are fixed camera views. Local 1800px WebPs provide fast viewing, with links to the full-resolution originals. `data.js` supplies the view and marker data, while `assets/sources.json` preserves original URLs. Markers use natural-image percentage coordinates.

The photo viewer distinguishes the decorative engine cover from the valve covers. Its head-gasket label identifies the head-to-block joint; it explicitly states that the gasket itself is concealed. Display engines have parts removed or sectioned. The photos should be consulted for visible factory detail when comparing the reconstruction.

Images © BMW AG. Original 2009 BMW media collection for the E70 X5 M / E71 X6 M:

https://newsroom.bmwgroup.com/americas/bmw-m-presents-two-ultra-high-performance-sports-activity-models-the-bmw-x5-m-and-x6-m

## Run locally

Serve this directory with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. ES modules require HTTP hosting; opening `index.html` directly with a file URL is unsupported.

## Render deployment

The repository stores this app in `s63-engine-viewer/` on the `s63-engine-explorer` branch. Use:

- Build command: `cd s63-engine-viewer && node build.mjs`
- Publish directory: `s63-engine-viewer/dist`

When running from inside the app directory, use `node build.mjs`. No dependency installation is required. The build copies only public runtime files, vendor modules, photographs and source metadata into `dist/`.

## Controls

- Drag: orbit; two fingers: pan and pinch; wheel: zoom.
- Arrow keys with the viewer focused: rotate.
- `+` / `−`: zoom; `R`: reset; `Escape`: dismiss component panels.
- Parts: find a component, change group visibility, show everything or hide the outer cover.
- Tap geometry: identify; Focus: recenter; Hide part: hide just the selected part; Isolate part: hide other part groups.

The canvas excludes hidden groups from picking. Movement and multi-touch gestures do not trigger part selection when released.
