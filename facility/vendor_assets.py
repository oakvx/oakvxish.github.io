#!/usr/bin/env python3
"""Vendor original CC0 Poly Haven 1K glTF bundles locally. Run from repository root."""
import json, pathlib, urllib.request, urllib.parse
root=pathlib.Path("facility/assets")
assets=json.loads((root/"manifest.json").read_text())
for a in assets:
    dest=pathlib.Path(a["local"])
    dest.parent.mkdir(parents=True,exist_ok=True)
    def get(url):
        with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"OAKVX Facility 07 asset installer"}),timeout=90) as r:
            return r.read()
    try:
        raw=get(a["remote"])
        model=json.loads(raw)
        assert model["asset"]["version"]=="2.0"
        for item in model.get("buffers",[])+model.get("images",[]):
            uri=item.get("uri","")
            if not uri or uri.startswith("data:"): continue
            path=(dest.parent / urllib.parse.unquote(uri)).resolve()
            if not path.is_relative_to(dest.parent.resolve()): raise ValueError("Unsafe asset path")
            path.parent.mkdir(parents=True,exist_ok=True)
            data=get(urllib.parse.urljoin(a["remote"],uri))
            path.write_bytes(data)
        dest.write_bytes(raw)
        print("Vendored",a["id"])
    except Exception as e:
        print("FAILED",a["id"],e)
        raise
