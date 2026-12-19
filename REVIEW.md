# Review instructions

Failure in this repo means broken GitHub Pages subpath hosting (`/ai-dev-hub/` assets or `public/data/*.json` returning 404), collector/frontend JSON schema mismatch that causes blank feeds, or weakened tests/checks. Those are always Important.

- Every claim about behavior must cite a file and line number as evidence.
- If a bug is part of a repeated pattern, call out the pattern so every instance gets fixed.
- When `vite.config.ts`, `scripts/collect.mjs`, or data loaders change, check that `/ai-dev-hub/` subpath fetches and empty/malformed feed fallbacks still work.
- Skip `package-lock.json`, `public/data/*.json` snapshots, and anything `scripts/check.sh` already checks.
- Style and naming suggestions are a Nit. Report at most 5 Nits per review.
