"""Verify and restore reviewed v88 files for GitHub Pages. Python 3.12+."""
from pathlib import Path
import hashlib, tarfile, tempfile
root = Path(__file__).resolve().parents[1]
dest = root / "source/public"
with tempfile.TemporaryFile() as stream:
    for line in (root / "assets/SHA256SUMS").read_text().splitlines():
        sha, name = line.split()
        part = (root / name).resolve()
        if part.parent != root / "assets" or not part.name.startswith("v88.tar.gz."):
            raise ValueError(name)
        data = part.read_bytes()
        if hashlib.sha256(data).hexdigest() != sha:
            raise ValueError("Checksum mismatch: " + name)
        stream.write(data)
    stream.seek(0)
    with tarfile.open(fileobj=stream,mode="r:gz") as archive:
        count = 0
        for member in archive:
            path = Path(member.name)
            if path.parts[0] not in {"data","papers","blog"} or ".." in path.parts or not (member.isfile() or member.isdir()):
                raise ValueError(member.name)
            if path.parts[0]=='data' and path.parts[:2]!=('data','lab-results'):
                raise ValueError('Only public Shanjia results may be published')
            archive.extract(member, dest, filter="data")
            count += int(member.isfile())
        print("Restored", count, "reviewed files")
