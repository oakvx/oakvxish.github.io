#!/usr/bin/env python3
"""Download published CC0 Poly Haven concrete maps at 1K, with integrity checks."""
import hashlib, json, pathlib, urllib.request, tempfile, shutil
asset="concrete_wall_005"
dest=pathlib.Path("facility/assets/concrete")
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Facility07/1.0 (oakvx.github.io)"}),timeout=90) as r:
        return r.read()
meta=json.loads(get("https://api.polyhaven.com/files/"+asset))
with tempfile.TemporaryDirectory() as td:
    stage=pathlib.Path(td)
    entries={}
    for key in ("diff","nor_gl","rough"):
        spec=meta[key]["1k"]["jpg"]
        data=get(spec["url"])
        if spec.get("size") and len(data)!=spec["size"]: raise ValueError("Size mismatch "+key)
        if spec.get("md5") and hashlib.md5(data).hexdigest()!=spec["md5"]: raise ValueError("Hash mismatch "+key)
        (stage/(key+".jpg")).write_bytes(data)
        entries[key]={"url":spec["url"],"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
    (stage/"manifest.json").write_text(json.dumps({"asset":asset,"source":"https://polyhaven.com/a/"+asset,"license":"CC0-1.0","maps":entries},indent=2))
    shutil.copytree(stage,dest,dirs_exist_ok=True)
print("Vendored verified concrete PBR maps")
