#!/usr/bin/env python3
"""Create granular Conventional Commits for the Salda hackathon tree."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

EXCLUDE_PREFIXES = (
    ".git/",
    ".impeccable/",
    ".ruff_cache/",
    ".venv/",
    "node_modules/",
    "apps/web/node_modules/",
    "apps/web/dist/",
    "apps/web/.astro/",
    "infra/terraform/.terraform/",
    "__pycache__/",
)


def run(cmd: list[str], check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, cwd=ROOT, check=check, text=True, capture_output=True)


def list_files() -> list[Path]:
    result = run(["git", "ls-files", "--others", "--exclude-standard"])
    files: list[Path] = []
    for line in result.stdout.splitlines():
        path = line.strip()
        if not path:
            continue
        if any(path.startswith(prefix) or f"/{prefix}" in f"/{path}" for prefix in EXCLUDE_PREFIXES):
            continue
        if path.endswith((".pyc", ".png.bak")):
            continue
        files.append(Path(path))
    return sorted(files, key=lambda p: str(p))


def message_for(path: Path) -> str:
    s = str(path).replace("\\", "/")
    name = path.stem

    if s == ".gitignore":
        return "chore: add gitignore for monorepo secrets and builds"
    if s == ".env.example":
        return "chore: add env example for local salda setup"
    if s == "LICENSE":
        return "docs: add project license"
    if s == "Makefile":
        return "build: add root makefile for hackathon workflows"
    if s == "README.md":
        return "docs: add salda monorepo readme"
    if s == "PRODUCT.md":
        return "docs: add product narrative for hackathon jury"
    if s == "":
        return "docs: add project notes"

    if s.startswith("docs/"):
        return f"docs: add {name.replace('_', ' ').replace('-', ' ')} guide"

    if s.startswith("infra/compose"):
        return f"chore(infra): add compose {name}"
    if s.startswith("infra/docker"):
        return f"chore(infra): add docker {name}"
    if s.startswith("infra/envoy"):
        return f"chore(infra): add envoy {name}"
    if s.startswith("infra/terraform"):
        return f"chore(infra): add terraform {name}"

    if s.startswith("apps/api/tests/"):
        return f"test(api): add {name.replace('_', ' ')}"
    if s.startswith("apps/api/"):
        if "domain" in s:
            return f"feat(api): add domain {name}"
        if "application" in s or "use_case" in s or "usecase" in s:
            return f"feat(api): add use case {name}"
        if "adapter" in s or "infrastructure" in s:
            return f"feat(api): add adapter {name}"
        if "port" in s:
            return f"feat(api): add port {name}"
        if s.endswith("pyproject.toml") or s.endswith("uv.lock"):
            return "build(api): add python package metadata"
        if s.endswith("README.md"):
            return "docs(api): add api package readme"
        return f"feat(api): add {name.replace('_', ' ')}"

    if s.startswith("apps/web/public/"):
        return f"feat(web): add public asset {path.name}"
    if s.startswith("apps/web/src/styles/"):
        return f"style(web): add {name} design tokens"
    if s.startswith("apps/web/src/pages/"):
        return f"feat(web): add {name} page"
    if s.startswith("apps/web/src/layouts/"):
        return f"feat(web): add {name} layout"
    if s.startswith("apps/web/src/components/"):
        kind = "feat"
        if "Tour" in name or "tour" in s:
            kind = "feat"
        return f"{kind}(web): add {name} component"
    if s.startswith("apps/web/src/features/"):
        return f"feat(web): add {name} feature module"
    if s.startswith("apps/web/"):
        if s.endswith("package.json") or s.endswith("pnpm-lock.yaml"):
            return "build(web): add frontend package lock"
        if s.endswith("astro.config.mjs") or s.endswith("tsconfig.json"):
            return "build(web): add astro typescript config"
        if s.endswith("AGENTS.md") or s.endswith("README.md"):
            return "docs(web): add frontend agent notes"
        return f"chore(web): add {path.name}"

    if s.startswith("scripts/"):
        return f"chore: add {name.replace('_', ' ')} script"

    return f"chore: add {path.name}"


def commit_file(path: Path) -> None:
    run(["git", "add", "--", str(path)])
    msg = message_for(path)
    # Keep subject within conventional bounds.
    msg = re.sub(r"\s+", " ", msg).strip()
    if len(msg) > 72:
        msg = msg[:69].rstrip() + "..."
    result = run(["git", "commit", "-m", msg], check=False)
    if result.returncode != 0:
        # Empty or hook rejection: unstage and continue.
        run(["git", "reset", "HEAD", "--", str(path)], check=False)
        sys.stderr.write(f"skip {path}: {result.stderr or result.stdout}\n")
        return
    print(msg)


def main() -> int:
    email = run(["git", "config", "user.email"]).stdout.strip()
    if email != "edglz.dev@gmail.com":
        sys.stderr.write(f"wrong email: {email}\n")
        return 1

    files = list_files()
    if not files:
        sys.stderr.write("no files to commit\n")
        return 1

    # Prefer ~150-200 commits: one file each when count is in range.
    print(f"committing {len(files)} files...")
    for path in files:
        commit_file(path)

    count = run(["git", "rev-list", "--count", "HEAD"]).stdout.strip()
    print(f"done: {count} commits")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
