# Facility 07

The active experience contains three exterior viewpoints of an abandoned Arctic industrial monument. Native vertical scrolling and scroll snapping control the camera; there is no HUD, terminal, flashlight, audio toggle, or interior scene. The relocation URL is a plain HTML link and works without WebGL or JavaScript.

The Russian title means “Nobody is here anymore”; the facade reads “Closed”. The site uses an industrial architectural aesthetic without political symbols or slogans.

The original portfolio remains preserved at `legacy-2025.html`. Earlier interior model bundles remain in the repository as archival assets but are not loaded by the current scene. The monument is loaded from `assets/monument.gltf` (instanced glTF 2.0); fire, smoke, and embers are animated in real time using GLSL. Three.js 0.170.0 is version-pinned through the import map. Serve the repository over HTTP for local testing.

## Hybrid ray tracing
Desktop high-quality rendering builds a static triangle BVH for the monument and rooftop. GLSL shadow/occlusion rays intersect real triangles (not screen depth); flame and fog animation, PBR surface shading and planar reflections still use the raster renderer. `?rt=1` forces the ray path; `?rt=0` disables it. Slow devices automatically revert to rasterization. No native DXR/RTX hardware acceleration or full-scene path tracing is claimed.

## Perimeter environment
`assets/perimeter.gltf` adds authored, instanced 3D fence mesh, leafless trees, guard cabin, drainage grates, broken road markings, guardrails and dead vegetation. It reuses locally vendored CC0 concrete and metal PBR textures. The original monument and all three camera views remain unchanged. The perimeter is raster shaded and casts real shadow-map shadows; it is not included in the static triangle ray-tracing BVH to preserve its traversal budget.

## Final passage to the new portfolio
The fourth scroll stop reveals the original portfolio's animated pond using a jagged split of the previous live render. The industrial renderer stops drawing during the transition and while the pond is visible. Scrolling back reverses the split. The permanent link to the new portfolio remains accessible.

The 29 original files under `facility/portal/assets/` and `facility/portal/gioco/` are byte-identical copies from [oakvx/oakvx.github.io@8867664b4d300e11c08bdcbe0cc2f2ebc71d1030](https://github.com/oakvx/oakvx.github.io/tree/8867664b4d300e11c08bdcbe0cc2f2ebc71d1030). The original `lago.js` and `giorno.js`, all pond textures and glTF dependencies, the original Three.js distribution and font licenses are preserved. The separate iframe uses its own import map; `frame.js` is a small lifecycle and pointer-event adapter, and the original hero layout/text is adapted for this final screen. No external page embed or screenshot replaces the real pond. No changes were made to the new portfolio repository.

The v22 cinematic finish uses an original diagonal slash, anticipation, a short hold at impact, directional speed lines, a single local glow, and textured debris cut from the captured WebGL frame. The 1.15-second timeline is reversible by scrolling and skips the effects under reduced motion. The original pond engine is unchanged; no third-party game assets are used.

V23 adds 84 perspective-projected textured fracture plates (two triangles per plate), a pressure ring, secondary fractures, and 96 small fragments. The original hero fades in over the pond after the tear. The permanent link becomes an explicit invitation to enter the new site; no automatic navigation occurs. Reduced motion uses a direct, quiet reveal.

## Rendering budget (v24)
Phone/touch devices and `quality=low` use a mobile profile regardless of `rt=1` or `quality=high`. The scene retains its original glTF structure and volumetric flames but uses a maximum 300k rendered pixels, 0.85 pixel ratio, 30 fps target, cheaper diffuse materials, seven 10-step flame volumes, one instead of six fire point lights, reduced smoke and vegetation detail, no HDR/RT/reflection pass, and simpler final split. The lake uses its original code and assets, capped to 24 fps and 0.75 DPR in mobile mode. The monument freezes before the lake renderer is loaded, and the pond stays paused until the reveal completes. Desktop defaults to raster and adapts on sustained missed budgets; explicit desktop `rt=1` enables BVH tracing but slow real hardware can still shed it. Actual iPhone GPU performance is not measured by Chromium software-rendered CI.

Mobile diffuse textures are downsampled to a maximum 512px dimension before GPU upload; the initial procedural 1024px fallback and expensive 256px smoke generation are avoided. Adaptive measurements include long frames rather than dropping the worst samples.

## Auto sensing (v26)
Quality now uses a bidirectional, measured controller. It starts conservatively, observes real draw intervals, p90 frame time, CPU submission time, and nonblocking EXT_disjoint_timer_query_webgl2 results when exposed. It drops a tier on sustained overload or severe stalls, probes a higher tier after five healthy windows and a 30-second downgrade cooldown, and resets samples on resize/visibility/portal transitions. Phone profiles retain a lighter asset ceiling; desktop can recover bloom, planar reflection and optional BVH rays (unless rt=0). Software renderer CI holds its initial quality for deterministic screenshots. `?debug=1` displays local measurements. The original pond assets remain untouched, but the vendored lago.js copy has a small timing/pixel-ratio API patch so the same controller can adapt it independently; the new portfolio repo is not modified. No GPU timer claim is made for browsers without the extension; they use observed frame cadence and reversible probes.
