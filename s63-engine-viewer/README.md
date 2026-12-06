# S63 Engine Explorer

A mobile-friendly 360° reference-based reconstruction of the original BMW S63 engine layout, with independently separable cylinder heads, two cooling-system studies, a moving four-stroke engine demonstration, and BMW factory photographs and cutaways.

## Interactive 3D view

The default page (`index.html`) renders real three-dimensional geometry with locally hosted Three.js. A one-finger drag or left mouse drag continuously orbits the engine. There are no horizontal rotation limits; the camera can also look down from above or up from underneath. Two fingers pan and pinch to zoom. The mouse wheel zooms and right mouse drag pans.

The viewer provides front, rear, left, right, top and bottom presets; reset and zoom buttons; keyboard controls; component identification by tapping visible geometry; highlight, focus, hide and isolate actions; and visibility switches for the major component groups. Three mode buttons select Explore, Cooling circuits or Run engine. The persistent notice distinguishes BMW-documented system inventory and firing order from approximate geometry and illustrative routing/timing. A WebGL failure offers the photo viewer instead.

### Explore

The Parts panel retains individual hide/isolate and category visibility controls. Two independent sliders lift the vehicle-right head assembly (cylinders 1–4) or vehicle-left head assembly (cylinders 5–8). Each head's valve cover, cams and valves move with it; its gasket receives a smaller visual separation. This is an assembly visualization, not a physical removal procedure: timing drives, manifolds and hoses are not disconnected as workshop steps. Restore assembled engine returns both head controls to zero and makes all engine parts visible.

### Cooling circuits

The initial cooling view shows the separate charge-air/intercooler loop. The Engine, Charge air and Both controls select circuits independently. Colored 3D components and circulation markers supplement functional SVG diagrams and BMW source details. Label visibility, flow markers and engine transparency are configurable. Billboard labels default off on screens up to 600px wide; the full-size component selector provides readable identification there. A component selector follows the active circuit; selected components can be hidden individually, and Show all restores the active circuit's components.

The original S63 charge-air inventory includes two electric pumps, two engine-mounted liquid-to-air coolers, a separate reservoir and two external heat exchangers. BMW documents the additional external exchanger in series with the existing one. The individual pump/cooler hose order is **not established by this reference**; the module groups these components without assigning a pump to a bank or inventing serial/parallel routing. The main circuit is separate and includes engine/turbo cooling; its turbo auxiliary electric pump is not one of the two charge-air circuit pumps.

The 3D hose routes and mounting locations are schematic. Moving circulation markers do not calculate coolant velocity, pressure or temperature. The source panel identifies the BMW-authored documentation, page ranges, source mirrors and uncertainty. See [ACCURACY.md](ACCURACY.md) for the source matrix and known limitations.

### Run engine

Entering Run restores assembled geometry, returns both head lifts to zero and makes every engine part visible. The transparent-exterior option reveals the internal mechanism while preserving the assembly. Parts can be hidden in Explore or Cooling mode and isolated in Explore; those actions are unavailable while running.

The rig animates crankshaft rotation, pistons and connecting rods, half-speed camshafts, valve motion, turbo impellers and accessory pulleys. Combustion pulses and colored intake/exhaust particles are optional educational cues. The UI provides Play/Pause, 0.25×–2× animation speed, a 0–720° cycle scrubber, cylinder selection, stroke readout and firing-order text. At 1×, one four-stroke cycle takes approximately 12 seconds for inspection. This is a slowed demonstration, not an operational-RPM display or fluid/combustion simulation.

Continuous playback retains an unwrapped crank angle to avoid accessory phase jumps between 720° cycles; stroke readouts wrap independently. Valve-event timing and lift profiles are idealized and do not model variable VANOS operating calibration. Turbo rotation is a visual multiplier, not a fixed crank-to-turbo gear ratio.

### Model scope

`engine-model.js` is an architectural reconstruction made from geometric primitives using the original S63 factory references. It is **not factory CAD, a scan, dimensionally verified repair geometry, or a complete technical model**. Shapes, component placement details, clearances, ports, hose routing and hidden internals are approximate or illustrative. Component labels explain the represented part; they do not prove that its modeled surfaces match an actual engine. Head-gasket geometry in the 3D model is illustrative.

The model helps orient the viewer around major engine assemblies. It cannot establish a leak diagnosis, prove access clearances or replace a repair procedure.

### Model contract and axes

`buildEngine(THREE)` exports `{root, parts, bounds, stats, rig}`. Each part has `id`, `name`, `description`, `category`, `group` and `approximate` metadata. The runtime maps independent part groups to visibility controls and mesh selection. The rig exposes `update(crankAngleRadians)`, `setHeadLift(bank, amount)`, `resetAssembled()`, `setRunning(bool)`, `getState()`, `setAirflowVisible(bool)` and `setCombustionVisible(bool)`. Banks use `a` for vehicle right and `b` for vehicle left. The UI drives the rig by crank angle; its visual RPM helper is not presented as an engine measurement.

`buildCoolingSystems(THREE, model)` exports `{root, parts, systems, sources, getDiagram, setVisible, setLabelsVisible, update}`. Circuit IDs are `engine`, `charge-air`, `both` and `none`. Cooling groups are managed by circuit mode rather than the engine category toggles. Visible geometry determines camera fitting, including external heat exchangers.

- +Y points up.
- +Z is the engine front, with belts, pulleys and charge-air coolers.
- −Z is the rear/flywheel side.
- X spans the two cylinder banks; the crankshaft runs along Z.

The 3D runtime is `viewer3d.js`; its independent stylesheet is `viewer3d.css`. `engine-model.js` owns the geometry and mechanical rig; `cooling-systems.js` owns the schematic circuit geometry, functional SVG diagrams and source data. Animated materials are kept outside the exterior-transparency/highlight clones. Hidden and transparent exterior meshes are excluded from picking so exposed components can be identified. `vendor/` contains Three.js 0.187.0 and matching OrbitControls/RoomEnvironment modules, along with the MIT license. The Three core module is locally bundled and minified. No runtime CDN, accounts, analytics, cookies, API keys or backend are required.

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

## Verification

Run `npm run check` for JavaScript syntax checks. Run `npm run test:mechanics` for the independent mechanical audit of the shared crank geometry, piston motion and head separation. The audit imports local modules and does not write external reports. `tests/` is deliberately excluded from the public `dist/` build.

Browser verification should cover independent head lift, resetting to a complete assembly before Run, pause/scrub/continuous rotation across cycle boundaries, separate coolant-circuit visibility, hidden-part picking, diagram/source dialogs, and touch orbit/pinch/pan on a narrow screen.
