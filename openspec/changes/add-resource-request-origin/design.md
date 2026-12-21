# Design: resource request origins

This change extends the resource lifecycle contract described by D30–D47.

## D48 — Resource request origin can override the provider

`ResourceDef.request.baseUrl` is an optional, resource-scoped override,
following the endpoint convention. The compiler resolves
`resource.request.baseUrl ?? provider.request.baseUrl`; compilation fails if
neither is available. Query strings and fragments remain invalid, and so does
a path: resource `utils.http` resolves paths against the origin, so a base
path would be dropped silently (endpoints concatenate theirs). A trailing
slash is not a path.

The compiled resource document retains its existing `request: { url }` shape.
The compiler places the resolved URL there, and resource `utils.http` continues
to resolve relative paths against that URL's origin. Credentials are injected
only when the target origin matches the resolved resource origin; explicit
cross-origin calls remain bare. Auth, credentials, and request timeouts remain
provider-owned.

The compiled resource document keeps its shape, and the engine does not
change: an older engine runs a resource doc whose origin came from the
resource exactly as it runs one whose origin came from the provider. So no
compatibility floor moves: `schema.resources_since` stays `0.5.0`, as do
`doc_format_since`, `fn_abi_since`, `async_since` and `spec_version`. The
resource def schema is a contract path, so `engine/deno.json` takes a patch
bump.
