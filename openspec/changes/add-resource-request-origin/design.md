# Design: resource request origins

This change extends the resource lifecycle contract described by D30–D47.

## D48 — Resource request origin can override the provider

`ResourceDef.request.baseUrl` is an optional, resource-scoped override,
following the endpoint convention. The compiler resolves
`resource.request.baseUrl ?? provider.request.baseUrl`; compilation fails if
neither is available. Query strings and fragments remain invalid.

The compiled resource document retains its existing `request: { url }` shape.
The compiler places the resolved URL there, and resource `utils.http` continues
to resolve relative paths against that URL's origin. Credentials are injected
only when the target origin matches the resolved resource origin; explicit
cross-origin calls remain bare. Auth, credentials, and request timeouts remain
provider-owned.

This changes the meaning of the resource document's request origin, but not
its shape or the function ABI. Advance `engine/deno.json` and
`schema.resources_since` to `0.6.0`, which floors resource docs and resource
functions at the new compatibility level. Keep `doc_format_since`,
`fn_abi_since`, `async_since`, and the general `spec_version` unchanged.
