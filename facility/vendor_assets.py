#!/usr/bin/env python3
"""Vendor original CC0 Poly Haven glTF files, textures and buffers using the published API."""
import hashlib, json, pathlib, shutil, tempfile, urllib.request, urllib.parse
root=pathlib.Path("facility/assets")
assets=json.loads((root/"manifest.json").read_text())
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"OAKVX-Facility07/1.0 (oakvx.github.io)"}),timeout=90) as r:
        return r.read()
def verified(file):
    data=get(file["url"])
    if file.get("size") and len(data)!=file["size"]: raise ValueError("File size mismatch: "+file["url"])
    if file.get("md5") and hashlib.md5(data).hexdigest()!=file["md5"]: raise ValueError("Hash mismatch: "+file["url"])
    return data
failures=[]
for a in assets:
    dest=pathlib.Path(a["local"])
    if dest.exists() and a.get("remote"):
        print("Already vendored",a["id"],flush=True)
        continue
    try:
        meta=json.loads(get("https://api.polyhaven.com/files/"+urllib.parse.quote(a["slug"])))
        spec=meta["gltf"]["1k"]["gltf"]
        raw=verified(spec); model=json.loads(raw)
        assert model["asset"]["version"]=="2.0"
        includes={str(pathlib.PurePosixPath(k)):v for k,v in spec.get("include",{}).items()}
        with tempfile.TemporaryDirectory() as td:
            stage=pathlib.Path(td)
            for item in model.get("buffers",[])+model.get("images",[]):
                uri=item.get("uri","")
                if not uri or uri.startswith("data:"): continue
                rel=str(pathlib.PurePosixPath(urllib.parse.unquote(uri)))
                path=(stage/rel).resolve()
                if not path.is_relative_to(stage.resolve()): raise ValueError("Unsafe asset path")
                path.parent.mkdir(parents=True,exist_ok=True)
                entry=includes.get(rel) or next((v for k,v in includes.items() if pathlib.PurePosixPath(k).name==path.name),None)
                if entry is None: raise ValueError("Dependency absent from official API: "+rel)
                data=verified(entry)
                if item.get("byteLength") and len(data)<item["byteLength"]: raise ValueError("Truncated buffer")
                path.write_bytes(data)
            (stage/dest.name).write_bytes(raw)
            shutil.copytree(stage,dest.parent,dirs_exist_ok=True)
        a["remote"]=spec["url"]
        print("Vendored",a["id"],flush=True)
        if a["id"] in ("factoryfacade","apartmentfacade"):
            print("Facade nodes:",[(n.get("name"),n.get("mesh")) for n in model.get("nodes",[])][:120],flush=True)
    except Exception as e:
        print("FAILED",a["id"],repr(e),flush=True)
        failures.append(a["id"])
# Preserve verified successful bundles even if another asset is unavailable.
(root/"manifest.json").write_text(json.dumps(assets,indent=2)+"\n")
if failures: print("Unavailable assets:",", ".join(failures),flush=True)
if len(failures)==len(assets): raise SystemExit(1)
