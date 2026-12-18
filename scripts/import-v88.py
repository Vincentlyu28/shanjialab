#!/usr/bin/env python3
"""Import both verified public v88 archives into a fresh checkout."""
import argparse, hashlib, json, shutil, tarfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent.parent
LARGE = ROOT / "large-assets"
MANIFEST = LARGE / "manifest.json"
ARCHIVES = {
 "ShanjiaLab-v88-01-Site.tar.gz": "1f7f0da495eb6544cc6da55632856696b36be626a112f045157f468e93e54f41",
 "ShanjiaLab-v88-02-Public-Data.tar.gz": "6d1103545b245faf4232ef3ef2345b115534587c0c16a4fb8e8fc76d933d451d",
}
def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()
def safe(s):
    p=PurePosixPath(s)
    if p.is_absolute() or ".." in p.parts: raise ValueError(s)
    return p
def restore():
    for item in json.loads(MANIFEST.read_text()):
        out=ROOT/safe(item["path"])
        out.parent.mkdir(parents=True, exist_ok=True)
        tmp=out.with_name(out.name+".tmp")
        with tmp.open("wb") as dst:
            for part in item["parts"]:
                with (ROOT/safe(part)).open("rb") as src: shutil.copyfileobj(src,dst)
        if sha(tmp)!=item["sha256"]: tmp.unlink(); raise ValueError("Checksum mismatch")
        tmp.replace(out)
def prepare(folder):
    if (ROOT/"source").exists() or LARGE.exists(): raise SystemExit("Use a fresh checkout.")
    for n,h in ARCHIVES.items():
        if sha(folder/n)!=h: raise ValueError("Checksum mismatch: "+n)
    records=[]; count=0
    for n in ARCHIVES:
        with tarfile.open(folder/n,"r:gz") as ar:
            for e in ar:
                p=safe(e.name); parts=p.parts
                if parts[:1]==("source",) and len(parts)>1: rel=Path(*parts)
                elif parts[:2]==("site","public") and len(parts)>2: rel=Path("source","public",*parts[2:])
                else: continue
                if e.isdir(): continue
                if not e.isfile() or any(x==".git" or x==".env" or (x.startswith(".env.") and x!=".env.example") for x in rel.parts):
                    raise ValueError("Review archive entry: "+str(rel))
                out=ROOT/rel
                if out.exists(): raise ValueError("Duplicate path: "+str(rel))
                with ar.extractfile(e) as src:
                    if e.size>=95*1024*1024:
                        d=LARGE/("asset-%03d"%len(records)); d.mkdir(parents=True)
                        paths=[]; h=hashlib.sha256()
                        for i,b in enumerate(iter(lambda:src.read(45*1024*1024),b"")):
                            part=d/("%04d.part"%i); part.write_bytes(b); h.update(b); paths.append(part.relative_to(ROOT).as_posix())
                        records.append({"path":rel.as_posix(),"parts":paths,"sha256":h.hexdigest(),"bytes":e.size})
                    else:
                        out.parent.mkdir(parents=True,exist_ok=True)
                        with out.open("wb") as dst: shutil.copyfileobj(src,dst)
                count+=1
    LARGE.mkdir(exist_ok=True)
    MANIFEST.write_text(json.dumps(records,ensure_ascii=False,indent=2)+"\n")
    with (ROOT/".gitignore").open("a") as f:
        f.write("\n/source/node_modules/\n/source/.next/\n/source/out/\n")
        for item in records: f.write("/"+item["path"]+"\n")
    print("Imported",count,"files; split",len(records),"large assets. Review before pushing.")
if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("folder",nargs="?",type=Path); p.add_argument("--restore-large",action="store_true"); a=p.parse_args()
    if a.restore_large: restore()
    elif a.folder: prepare(a.folder.expanduser().resolve())
    else: p.error("Provide archive folder or --restore-large")
