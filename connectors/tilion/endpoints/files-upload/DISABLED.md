# Upload File is disabled

`endpoint.disabled.ts` is intentionally not named `endpoint.ts`, so the loader
skips it and it is not in the compiled bundle or the Monid listing.

Why: Tilion's `PUT /v1/session/{session_id}/files/{path}` writes the RAW request
body to the file (`api/session_files.py`, streamed). This endpoint sends a JSON
`{content_base64}` body, so the upload would store the JSON text, not the file.
Rename to `endpoint.ts` (and restore its test from git history) once the engine
can send a decoded binary body.
