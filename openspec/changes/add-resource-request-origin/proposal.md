# Proposal: resource request origins

## Why

Some providers expose resource lifecycle APIs on a host different from their
other endpoints. Resource definitions currently inherit only the provider's
request origin, so their lifecycle functions cannot make authenticated
same-origin calls to those separate hosts.

## What changes

- Allow a resource definition to optionally declare `request.baseUrl`.
- Resolve the resource URL from `resource.request.baseUrl ??
  provider.request.baseUrl` during compilation.
- Keep the compiled resource document self-contained; its existing
  `request.url` carries the resolved URL and determines the origin used by
  `utils.http` and same-origin credential injection.
- Preserve the provider URL as the default and leave the function ABI
  unchanged.

## Impact

The engine takes a patch bump; no compatibility floor moves, because the
compiled resource document keeps its shape. Endpoint docs, provider auth, and
resource lifecycle function signatures do not change. A resource base URL
with a path now fails compilation instead of losing the path at run time.
