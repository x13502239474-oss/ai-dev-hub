# Project Rules

Run `bash scripts/check.sh` to verify changes. CI runs the exact same script on every PR.

## What you cannot see from the code

- Production is deployed to GitHub Pages at `/ai-dev-hub/` using `VITE_BASE_PATH=/ai-dev-hub/`. Keep asset and data URLs compatible with both subpath (`/ai-dev-hub/`) and relative (`./`) bases, because hardcoded `/assets/...` or `/data/...` paths 404 in production.
- `public/data/**` is updated every 3 hours by `.github/workflows/collect-and-deploy.yml`. Do not hand-edit snapshot JSON files to work around UI bugs, and keep collector output schemas backwards-compatible with the frontend.
- Do not modify `scripts/check.sh`, `.claude/hooks/`, `.claude/settings.json`, or `tests/acceptance/` to make a failing check pass; if a check appears wrong, stop and explain why.
- Do not push directly to `main` or merge PRs autonomously, because pushes to `main` automatically deploy to GitHub Pages.
