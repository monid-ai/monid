# Parallel connector

## ADDED Requirements

### Requirement: Anonymous search and fetch

The catalog SHALL expose `parallel#mcp/search` and `parallel#mcp/fetch`
through `https://mcp.parallel.ai/mcp`, without credential fields or auth headers.
Both endpoints SHALL use the FREE usage model.

#### Scenario: User selects search

- **WHEN** the caller supplies an objective and related search queries
- **THEN** the connector invokes `web_search` and returns its structured results.

#### Scenario: User selects fetch

- **WHEN** the caller supplies up to 20 HTTP/HTTPS URLs, in any scheme case
- **THEN** the connector invokes `web_fetch` and returns results and per-URL errors.

#### Scenario: User continues a conversation

- **WHEN** the caller passes the `session_id` returned by an earlier result
- **THEN** the connector forwards it unchanged in the tool arguments.

### Requirement: MCP protocol and errors

Each run SHALL initialize the supported protocol, propagate the session header
when provided, send the initialized notification, and invoke the selected tool.
All requests SHALL identify Monid with a project User-Agent. The connector SHALL
accept JSON and finite SSE POST responses and match JSON-RPC reply IDs.
HTTP failures, JSON-RPC errors, tool errors and malformed replies SHALL become
provider errors with zero usage. Session termination SHALL be best-effort and
SHALL NOT replace the tool outcome. The timeouts of all requests in one run
SHALL together fit within the run timeout.

#### Scenario: Tool failure

- **WHEN** a 200 reply contains `isError: true` or a JSON-RPC error
- **THEN** the run reports a provider error rather than successful search output.

#### Scenario: Rate limited

- **WHEN** a protocol request returns 429
- **THEN** the run returns the provider failure without automatic retries.

#### Scenario: One slow page in a fetch

- **WHEN** one of several URLs is slow or unresponsive
- **THEN** the fetch request may take up to 90 seconds, and the run returns the
  pages that succeeded together with per-URL errors.
