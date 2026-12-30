# Proposal: add-connector-kavela

## Why

Nothing in the catalogue puts a page or an app online. An agent that made a
report, a sign-up form or a small app has nowhere to publish it. Kavela hosts
all three behind one API, and a hosted page is something the buyer owns and
rents by the month, which the resource lifecycle already models (saperly).

## What Changes

- **connectors/kavela**: 8 endpoints (`publish`, `publish-form`,
  `publish-app`, `update`, `answers`, `list`, `get`, `release`); Bearer auth;
  every upstream call is a POST with a JSON body.
- **`kavela/page` resource**: rent of one month from the day it was made, 0.20
  on the card; a page with a form and a full app report 1.20.
- **connectors/categories.ts**: new leaf `web-hosting`.

## Capabilities

- `kavela-connector`

## Non-goals

- Live rooms, custom domains, card payments and secrets: Kavela opens them to
  the owner of a page once it is claimed.
- A live test: it needs Kavela's production key.
