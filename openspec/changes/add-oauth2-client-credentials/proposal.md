# Proposal: add-oauth2-client-credentials

## Why

Every auth fn so far puts a fixed secret on the request. A vendor whose API
takes only short-lived OAuth 2.0 access tokens cannot be connected: the
client ID and secret have to be traded at a token endpoint first, the auth
slot is pure, and a lifecycle fn that did the trade would hold the token,
which breaks "fns never see credentials".

The concrete need is **Phron** (Linux sandboxes): its management API takes an
access token of an API client, valid for about 30 minutes.

## What Changes

- `auth.oauth2: { tokenUrl }` (https), beside `inject` and `credentials` on a
  provider or endpoint. `credentials` then declares `clientId` and
  `clientSecret` (compile error otherwise).
- `applyAuth` performs the client-credentials grant (RFC 6749 §4.4, HTTP
  Basic) before `inject`, which receives the token as `params.apiKey`, so
  `presets.auth.bearer()` works unchanged.
- A token is reused until a minute before expiry; concurrent calls share one
  exchange; redirects are not followed. 429 / 5xx are retriable, any other
  refusal is `MISSING_CREDENTIAL`. The response body is never quoted.
- The exchange uses its own `TokenSource`, not the transport's `fetch`, so a
  recording never captures a token and replay needs no token call.
- Engine 0.7.0; docs that declare `oauth2` floor there
  (`schema.oauth2_since`). Docs without it compile byte-identically.

## Hosted platform

The hosted Relay runs the same auth procedure. It needs this engine release,
credentials with `clientId` and `clientSecret` in the Broker, and egress to
the declared token URL. Until then a connector that declares `oauth2` runs
locally only.
