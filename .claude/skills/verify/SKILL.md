---
name: verify
description: Build and verify ai-dev-hub with GitHub Pages subpath hosting from a fresh state.
---

# Verify

Run these steps after any non-trivial change and include the actual output in your PR description:

1. Run the deterministic check script:
   ```bash
   bash scripts/check.sh
   ```
2. Preview the production bundle under the real subpath without a GUI:
   ```bash
   VITE_BASE_PATH=/ai-dev-hub/ npm run build
   npx vite preview --host 127.0.0.1 --port 4173
   ```
3. Verify the real rendered entry and a failure path:
   - Confirm `http://127.0.0.1:4173/ai-dev-hub/` returns HTTP 200 with the app root and no missing JS/CSS asset URLs.
   - Verify an unknown route falls back or renders cleanly without uncaught console errors.
   - If collector logic changed, run `npm run collect:dry` and verify it exits cleanly without mutating `public/data/`.
4. Stop the preview server cleanly and report the exact commands and observed output.
