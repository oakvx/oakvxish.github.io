# Facility 07

The former portfolio is archived at `legacy-2025.html`. The new site uses Three.js 0.170.0 with GLTFLoader. The architectural shell is an original authored glTF; the furniture and electronics use independently published CC0 glTF models listed in `assets/manifest.json` (Poly Haven). Webs and ice are purpose-built procedural meshes. Run `python3 facility/vendor_assets.py` from the repository root to download the actual models, buffers and texture files. The browser tries local assets first and the Poly Haven CDN second. Missing downloads are not replaced with fake primitive props. The model orientation and PBR textures require visual verification. The relocation link is always a plain HTML link and the legacy archive remains accessible if WebGL fails.

Asset credits and sources are in `assets/manifest.json`. Concrete Wall 005 texture: Poly Haven, CC0. Three.js: MIT.
