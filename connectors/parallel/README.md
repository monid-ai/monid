# Parallel MCP

Free web search and page extraction with no Parallel account or API key, through
the anonymous tools of the
[Parallel MCP server](https://docs.parallel.ai/integrations/mcp/quickstart).
Search uses Fast mode. The free tier has lower rate limits than a Parallel
account and suits personal, light use.

From the repository root, with Deno 2.x installed:

```bash
deno task check && deno task test
deno task catalog inspect 'parallel#mcp/search'
deno task engine:run 'parallel#mcp/search' --body '{"objective":"Find the official Deno 2 release announcement","search_queries":["Deno 2 release official"]}'
deno task engine:run 'parallel#mcp/fetch' --body '{"urls":["https://deno.com/blog/v2.0"],"objective":"Deno 2 release features"}'
```

Every result includes a `session_id`. Leave it out on the first call, then pass
the returned value unchanged to related search and fetch calls in the same
conversation; do not generate one. `client_model` is optional; supply the exact
runtime model identifier only when known. `parallel#mcp/fetch` accepts up to 20
HTTP/HTTPS URLs, an optional objective (up to 200 characters), `search_queries`,
`full_content` and `allow_live_fetch`. Prefer focused excerpts; full markdown
can be large. Fetch returns successful results and per-URL errors.

The connector returns each tool's `structuredContent` directly. Both endpoints
use the FREE usage model and do not forward vendor credentials. These settings
and the MCP session live in `schema/mcp.ts`, and each endpoint spreads them.
Keep them off the provider, or a keyed REST endpoint added later would inherit
them and run free. Each engine run opens its own Streamable HTTP MCP session and
terminates it best-effort. Finite SSE POST replies, which Parallel sends, and
JSON replies are supported. There is no persistent stream, SSE reconnection or
automatic retry. JSON-RPC and tool errors, replies that break the protocol, and
results without the fields Parallel's output schema requires become 502 provider
errors; `providerHttpStatus` keeps the status Parallel answered with. The tool
request timeout is 30 seconds for search and 90 seconds for fetch, because live
pages can take up to a minute. Session setup and cleanup have shorter timeouts,
so a whole run stays within 120 seconds.

Replay tests run offline. The two success fixtures are trimmed recordings of
anonymous calls on 2026-12-28, with session and result ids replaced by fixed
placeholders. Protocol failures and JSON responses use synthetic test responses.

Live tests are skipped unless `PARALLEL_API_KEY` is set. Any value opens them,
because the connector never sends it:

```bash
PARALLEL_API_KEY=unused deno task test:live connectors/parallel
```
