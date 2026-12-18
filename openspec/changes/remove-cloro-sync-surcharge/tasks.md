# Tasks: remove-cloro-sync-surcharge

## 1. Vendor surface

- [x] 1.1 Read the new rate card (https://cloro.com/docs/guides/providers)

## 2. Connector

- [x] 2.1 Every endpoint: the base line drops by 2 credits
- [x] 2.2 `provider.ts` and the endpoint notes: no sync surcharge

## 3. Tests

- [x] 3.1 `provider.test.ts`: card, estimate and claim values; the
      recordings show the card as `mismatch`
- [x] 3.2 `deno task check` and `deno test -A connectors/cloro` pass
