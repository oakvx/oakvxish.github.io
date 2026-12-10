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
    aliases={"diff":("diff","diffuse","albedo","basecolor","base_color","color"),"nor_gl":("nor_gl","normal_gl","normal","normalgl"),"rough":("rough","roughness")}
    def locate(kind):
        candidates=[]
        for name, sizes in meta.items():
            if not isinstance(sizes,dict): continue
            formats=sizes.get("1k",{})
            if not isinstance(formats,dict): continue
            for fmt, entry in formats.items():
                if not isinstance(entry,dict) or not entry.get("url"): continue
                url=entry["url"].lower()
                if fmt.lower() not in ("jpg","jpeg","png"): continue
                key=name.lower().replace(" ","_")
                score=0
                if key in aliases[kind]: score=2
                if ("_"+kind+"_1k") in url: score=5
                if kind=="nor_gl" and ("nor_dx" in url or "directx" in key): score=0
                if score: candidates.append((score+(.2 if fmt.lower() in ("jpg","jpeg") else 0),entry))
        if not candidates: raise ValueError(f"No {kind} 1K map. Available keys: {list(meta)}")
        return max(candidates,key=lambda x:x[0])[1]
    print("Available maps:",list(meta),flush=True)
    for key in ("diff","nor_gl","rough"):
        spec=locate(key)
        data=get(spec["url"])
        if spec.get("size") and len(data)!=spec["size"]: raise ValueError("Size mismatch "+key)
        if spec.get("md5") and hashlib.md5(data).hexdigest()!=spec["md5"]: raise ValueError("Hash mismatch "+key)
        (stage/(key+".jpg")).write_bytes(data)
        entries[key]={"url":spec["url"],"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
    (stage/"manifest.json").write_text(json.dumps({"asset":asset,"source":"https://polyhaven.com/a/"+asset,"license":"CC0-1.0","maps":entries},indent=2))
    shutil.copytree(stage,dest,dirs_exist_ok=True)
print("Vendored verified concrete PBR maps")
