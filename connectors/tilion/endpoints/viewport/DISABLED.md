# Resize Viewport is disabled

`endpoint.disabled.ts` is intentionally not named `endpoint.ts`, so the loader
skips it and it is not in the compiled bundle or the Monid listing.

Why: on prod back.tilion.dev (2026-12-07, team key) a viewport resize answers
200 but leaves the session undrivable (navigate, request, context, screenshot
and save-auth all failed on 7/7 sessions right after). Rename to `endpoint.ts`
once the resize leaves the session drivable.
