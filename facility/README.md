# Facility 07

The active experience contains three exterior viewpoints of an abandoned Arctic industrial monument. Native vertical scrolling and scroll snapping control the camera; there is no HUD, terminal, flashlight, audio toggle, or interior scene. The relocation URL is a plain HTML link and works without WebGL or JavaScript.

The Russian title means “Nobody is here anymore”; the facade reads “Closed”. The site uses an industrial architectural aesthetic without political symbols or slogans.

The original portfolio remains preserved at `legacy-2025.html`. Earlier interior model bundles remain in the repository as archival assets but are not loaded by the current scene. The monument is loaded from `assets/monument.gltf` (instanced glTF 2.0); fire, smoke, and embers are animated in real time using GLSL. Three.js 0.170.0 is version-pinned through the import map. Serve the repository over HTTP for local testing.

## Hybrid ray tracing
Desktop high-quality rendering builds a static triangle BVH for the monument and rooftop. GLSL shadow/occlusion rays intersect real triangles (not screen depth); flame and fog animation, PBR surface shading and planar reflections still use the raster renderer. `?rt=1` forces the ray path; `?rt=0` disables it. Slow devices automatically revert to rasterization. No native DXR/RTX hardware acceleration or full-scene path tracing is claimed.

## Perimeter environment
`assets/perimeter.gltf` adds authored, instanced 3D fence mesh, leafless trees, guard cabin, drainage grates, broken road markings, guardrails and dead vegetation. It reuses locally vendored CC0 concrete and metal PBR textures. The original monument and all three camera views remain unchanged. The perimeter is raster shaded and casts real shadow-map shadows; it is not included in the static triangle ray-tracing BVH to preserve its traversal budget.
