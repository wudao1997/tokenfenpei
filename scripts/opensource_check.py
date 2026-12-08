"""Build a source-only candidate from an explicit allowlist. Never upload this folder wholesale."""
import hashlib
import json
import os
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
FILES = {"README.md", "LICENSE", "SECURITY.md", ".gitignore", "package.json"}
TREES = ("apps/service/src/", "apps/service/tests/", "apps/web/src/", "apps/web/tests/",
         "apps/web/public/", "docs/", "scripts/", "templates/", "skills/", "tools/windows/")
CONFIG = {"package.json", "package-lock.json", "tsconfig.json", "tsconfig.app.json",
          "vite.config.ts", "index.html"}
EXTENSIONS = {".md", ".json", ".ts", ".mjs", ".py", ".vue", ".css", ".html", ".svg", ".ps1", ".cs"}
PATTERNS = {
    "credential": r"(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)",
    "personal path": r"[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s\"']+",
    "email": r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",
    "phone": r"(?<!\d)1[3-9]\d{9}(?!\d)",
}

def selected():
    paths = []
    for directory, dirs, names in os.walk(ROOT, followlinks=False):
        dirs[:] = [name for name in dirs if name not in {
            "node_modules", "dist", ".git", ".tmp", "data", "logs", "captures_sanitized",
            "exports", "release", ".agents", ".codex"
        } and not (Path(directory) / name).is_symlink()]
        paths.extend(Path(directory) / name for name in names)
    for p in sorted(paths):
        rel = p.relative_to(ROOT).as_posix()
        if p.is_symlink():
            continue
        if not p.is_file() or any(x in {"node_modules", "dist", ".git", ".tmp"} for x in p.parts):
            continue
        if rel in FILES or (p.suffix in EXTENSIONS and rel.startswith(TREES)) or (
            p.parent in {ROOT / "apps/service", ROOT / "apps/web"} and p.name in CONFIG
        ):
            yield p, rel

def main():
    files = list(selected())
    findings = []
    for p, rel in files:
        for number, line in enumerate(p.read_text(encoding="utf-8-sig").splitlines(), 1):
            for kind, pattern in PATTERNS.items():
                for match in re.finditer(pattern, line):
                    # The sole known fixture is deliberately nonfunctional.
                    if rel == "apps/service/tests/zhineng_luyou.test.ts" and match.group() == "sk-" + "test-only-1234567890":
                        continue
                    findings.append({"file": rel, "line": number, "kind": kind})
    if findings:
        print(json.dumps({"passed": False, "findings": findings}, ensure_ascii=False, indent=2))
        raise SystemExit(1)
    out = ROOT / ".tmp" / "opensource"
    out.mkdir(parents=True, exist_ok=True)
    manifest = [{"path": rel, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p, rel in files]
    with zipfile.ZipFile(out / "source-candidate.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        for p, rel in files:
            archive.writestr(rel, p.read_bytes())
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"passed": True, "files": len(files), "archive": str(out / "source-candidate.zip")}, ensure_ascii=False))

if __name__ == "__main__":
    main()
