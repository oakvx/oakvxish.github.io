# Facility 07

The former portfolio is archived at `legacy-2025.html`. The new site uses Three.js 0.170.0 with GLTFLoader. The architectural shell is an original authored glTF. The six CC0 Poly Haven prop bundles are vendored in `assets/` with their original glTF files, geometry buffers and 1K PBR textures. Webs and ice are purpose-built procedural meshes.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000/`. The page uses Three.js from a version-pinned CDN. Run `python3 facility/vendor_assets.py` only to refresh the upstream model bundles. The browser tries local models first; no primitive stand-ins are used when prop downloads fail.

The relocation link is always a plain HTML link and the legacy archive remains accessible if WebGL fails. Model orientation, lighting and camera composition still require visual browser verification.

## Credits

Asset credits and source URLs are in `assets/manifest.json`. Concrete Wall 005 texture: Poly Haven, CC0. Three.js: MIT.

Vendored assets: desk, chair, rack, power box, CRT television, industrial pipe lamp. The asset vendoring workflow completed successfully.
