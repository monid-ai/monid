# Tasks: add-cloro-meta-ai

## 1. Vendor surface

- [x] 1.1 Read the request body, the countries and the card from cloro's
      `metaAiSchema` and the credit constants (4 base, +2 for `state`)

## 2. Connector

- [x] 2.1 Add `endpoints/meta-ai/` (`cloro#monitor/meta-ai`), async run,
      card 6 plus 2 for `state`
- [x] 2.2 `provider.ts`: summary, description and notes name Meta AI

## 3. Tests and lock

- [x] 3.1 `provider.test.ts`: cards, estimate, strict input, async list,
      doc count 8
- [x] 3.2 `ids.lock.json`: add `cloro#monitor/meta-ai` (see
      remove-cloro-copilot-perplexity design D2)
- [x] 3.3 `deno check` and `deno test -A connectors/cloro` pass
- [x] 3.4 Record real `cloro#monitor/meta-ai` fixtures (an answer, an
      answer about places, a one-word answer, a refusal) and measure the
      latency (7-19 s)
- [x] 3.5 An empty answer is free; a country Meta AI does not serve is
      cloro's own 400; the receipt is read as a decimal number
