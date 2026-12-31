# Proposal: add-connector-kavela

## Why

Nothing in the catalogue puts a page or an app online. An agent that made a
report, a sign-up form or a small app has nowhere to publish it. Kavela hosts
all three behind one API, and a hosted page is something the buyer owns and
rents by the month, which the resource lifecycle already models (saperly).

## What Changes

- **connectors/kavela**: 15 endpoints (`publish`, `publish-form`,
  `publish-app`, `update`, `answers`, `list`, `get`, `release`, `manage`,
  `credits`, `traffic`, `domain`, `domain-release`,
  `whatsapp`, `whatsapp-release`); Bearer auth; every
  upstream call is a POST with a JSON body.
- **`kavela/page` resource**: rent of one month from the day it was made, 0.20
  on the card; a page with a form and a full app report 1.20.
- **`kavela/domain` resource**: the user's own domain on a page, 5.00 a month.
- **`kavela/whatsapp` resource**: an app's AI agent open to the shop's customers
  on the shop's own WhatsApp, 15.00 a month.
- **connectors/categories.ts**: new leaf `web-hosting`.

## Capabilities

- `kavela-connector`

## Non-goals

- Search indexing on `*.kavela.app`: Kavela opens it once a page is claimed. A
  page on its own domain is indexed there.
- A live test: it needs Kavela's production key.
