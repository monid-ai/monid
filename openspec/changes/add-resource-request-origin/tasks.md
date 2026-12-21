# Tasks: resource request origins

- [x] 1. Add optional `request.baseUrl` to the resource definition schema.
- [x] 2. Resolve and validate resource-specific base URLs in the compiler.
- [x] 3. Test provider fallback, resource override, URL validation, and
      same-origin credential scoping.
- [x] 4. Document resource request origins and record D48.
- [x] 5. Patch-bump the engine; keep `resources_since` (the doc shape is unchanged).
- [x] 6. Run focused resource tests, workspace type-check, full catalog
      compilation, lint/format checks, and compatibility-floor verification.
- [ ] 7. Complete the full replay test suite in CI.
- [x] 8. Reject a path in the resolved resource base URL.
