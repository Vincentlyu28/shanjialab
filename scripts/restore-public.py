"""Verify and restore reviewed v88 files for GitHub Pages. Python 3.12+."""
from pathlib import Path
import hashlib, json, re, shutil, tarfile, tempfile
root = Path(__file__).resolve().parents[1]
dest = root / "source/public"
evaluation = Path("data/lab-results/2026-09")
# The legacy transport includes raw samples. Never extract them into the public tree.
for name in ("answers", "previews", "previews-66"):
    directory = dest / evaluation / name
    if directory.exists():
        shutil.rmtree(directory)
# The formal site no longer publishes the Paper Reviews section.
# Preserve its reviewed source/archive in Git, not in the generated public directory.
if (dest / "papers").exists():
    shutil.rmtree(dest / "papers")
archived_sample_ids = set()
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
            if path.parts[0] == "papers":
                continue
            if path.parts[0]=='data' and path.parts[:2]!=('data','lab-results'):
                raise ValueError('Only public Shanjia results may be published')
            if path.parts[:4] == (*evaluation.parts, "answers"):
                if member.isfile():
                    archived_sample_ids.add(path.stem)
                continue
            archive.extract(member, dest, filter="data")
            count += int(member.isfile())
        print("Restored", count, "reviewed files")

# Publish only the separately reviewed 66-character snapshot from the Sites version.
preview_rows = json.loads((root / "scripts/shanjia-public-previews-66.json").read_text())
preview_dir = dest / evaluation / "previews-66"
preview_dir.mkdir(parents=True, exist_ok=True)
seen = set()
fields = {"sample_id", "track", "product_id", "specialty", "run", "prompt_preview", "answer_preview"}
observations = json.loads((dest / evaluation / "observations.json").read_text())
expected = {row["sample_id"]: (side, row["id"], row["specialty"], row["run"])
            for side, samples in observations["tracks"].items() for row in samples}
for row in preview_rows:
    if set(row) != fields:
        raise ValueError("Unexpected public preview fields")
    key = row["sample_id"]
    if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9-]+", key) or key in seen:
        raise ValueError("Invalid public preview identity")
    if expected.get(key) != (row["track"], row["product_id"], row["specialty"], row["run"]):
        raise ValueError("Public preview does not match observations")
    for field in ("prompt_preview", "answer_preview"):
        if not isinstance(row[field], str) or not 1 <= len(row[field]) <= 96:
            raise ValueError("Invalid public preview length")
    seen.add(key)
    (preview_dir / (key + ".json")).write_text(json.dumps(row, ensure_ascii=False) + "\n")
assert len(seen) == 210 and seen == archived_sample_ids == set(expected)
print("Restored 210 public excerpts; skipped all legacy raw responses")
