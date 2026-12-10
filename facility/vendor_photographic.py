#!/usr/bin/env python3
"""Vendor measured sky radiance and photographed ground PBR maps from Poly Haven."""
import hashlib,json,pathlib,urllib.request,tempfile,shutil
root=pathlib.Path("facility/assets/photographic")
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Facility07/1.0 (oakvx.github.io)"}),timeout=120) as r: return r.read()
def verified(spec):
    data=get(spec["url"])
    if spec.get("size") and len(data)!=spec["size"]: raise ValueError("File size mismatch")
    if spec.get("md5") and hashlib.md5(data).hexdigest()!=spec["md5"]: raise ValueError("Hash mismatch")
    return data
def maps(slug):
    meta=json.loads(get("https://api.polyhaven.com/files/"+slug))
    for kind,aliases in {"diff":["diff","diffuse","albedo","basecolor","color"],"nor_gl":["nor_gl","normal_gl","normal"],"rough":["rough","roughness"]}.items():
        candidates=[]
        for name,sizes in meta.items():
            if not isinstance(sizes,dict): continue
            for fmt,entry in sizes.get("1k",{}).items():
                if fmt not in ("jpg","png") or not isinstance(entry,dict) or not entry.get("url"): continue
                score=5 if "_"+kind+"_1k" in entry["url"].lower() else (2 if name.lower() in aliases else 0)
                if kind=="nor_gl" and "nor_dx" in entry["url"].lower(): score=0
                if score: candidates.append((score+(.2 if fmt=="jpg" else 0),entry,fmt))
        if not candidates: raise ValueError(f"{slug} has no {kind}: {list(meta)}")
        _,spec,fmt=max(candidates,key=lambda x:x[0])
        yield kind+"."+fmt,spec
def download_bundle(name,slug,specs):
    dest=root/name
    with tempfile.TemporaryDirectory() as td:
        stage=pathlib.Path(td)
        files={}
        for filename,spec in specs:
            data=verified(spec);(stage/filename).write_bytes(data)
            files[filename]={"url":spec["url"],"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
        (stage/"manifest.json").write_text(json.dumps({"asset":slug,"source":"https://polyhaven.com/a/"+slug,"license":"CC0-1.0","files":files},indent=2))
        shutil.copytree(stage,dest,dirs_exist_ok=True)
    print("Vendored",name,flush=True)
failures=[]
for name,slug in [("asphalt","worn_asphalt"),("rubble","rubble")]:
    try: download_bundle(name,slug,maps(slug))
    except Exception as e: failures.append(name);print("FAILED",name,repr(e),flush=True)
try:
    slug="overcast_soil_puresky";meta=json.loads(get("https://api.polyhaven.com/files/"+slug))
    candidates=[]
    for name,sizes in meta.items():
        if isinstance(sizes,dict):
            for res in ("2k","1k"):
                spec=sizes.get(res,{}).get("hdr")
                if isinstance(spec,dict) and spec.get("url"): candidates.append((2 if res=="2k" else 1,spec))
    if not candidates: raise ValueError("No HDR format in "+str(list(meta)))
    download_bundle("sky",slug,[("sky.hdr",max(candidates,key=lambda x:x[0])[1])])
except Exception as e: failures.append("sky");print("FAILED sky",repr(e),flush=True)
if len(failures)==3: raise SystemExit(1)
