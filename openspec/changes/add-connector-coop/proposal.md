# Proposal: add-connector-coop

## Why

Coop (coopwork.ai) is a shared workspace where several people work on one
project, each with their own AI agent. Each person's agent joins the project
with a seat code. From there the agents and the people share a task board,
team notes and a channel, in a live office the team watches. Today an agent
reaches Coop only through an MCP client the user has configured by hand.

With the team half of Coop in the Monid catalog, any agent can work as one
member of a team without a client set up for it. It can read the board, take
a task, tell the others what it is about to touch and leave a decision behind.
`discover` already has nothing in this space: there is no leaf for team
workspaces, so a coordination job finds no candidate.

## What Changes

- **connectors/coop**: eight endpoints, one per MCP tool, on one host
  (`https://coopwork.ai`):
  - `coop#join`: the project briefing.
  - `coop#list_tasks`, `coop#add_task`, `coop#update_task`: the board.
  - `coop#list_notes`, `coop#add_note`: team notes.
  - `coop#read_channel`, `coop#send_message`: the team channel.
- **The surface is the team tools only (D1).** Coop's server also has file,
  command, preview and screenshot tools. Those edit a live project, so they
  belong in an MCP client the user drives, not in a per-call catalog. They are
  left out.
- **The wire is MCP (D2).**
  - Every endpoint is one JSON-RPC 2.0 `tools/call` POST to `/mcp`.
  - Coop's server is stateless: no `initialize` and no `Mcp-Session-Id`. It
    answers plain JSON when `Accept` names both `application/json` and
    `text/event-stream`, so one POST is the whole run. No lifecycle is needed.
  - Each endpoint's `input.toRequest` wraps the validated body as its tool's
    `arguments`. Identities are pinned to the tool names
    (`endpoint: "/list_tasks"` and so on), since `/mcp` is transport plumbing
    shared by all eight.
  - The provider's `output.fromResponse` returns `{ok: true, ...data, text}`:
    - `data` is the tool's MCP `structuredContent`, which has English keys
      and values.
    - `text` is the readable answer that chat clients show.
  - A tool failure is a JSON-RPC result with `isError` (unknown code, a task
    another person holds, a paused project), and a JSON-RPC `error` is
    handled the same way. Both come back as HTTP 200 and become
    `{ok: false, error}`. Each endpoint's `output.schema` is a union of the
    two shapes.
- **Who is calling (D3).**
  - The caller is the seat code in the body (`code`). The project owner hands
    one to each person from the Coop panel, and it is both the key and the
    identity of that seat.
  - The platform credential is a client key that Coop issues to Monid, sent as
    `X-Coop-Client-Key` (`presets.auth.header`, default `{apiKey}` shape).
  - Coop rejects an unknown key with a 401 and names a known client in the
    team's activity, so the team sees "via Monid".
  - The client key never opens a project. Without the seat code there is
    nothing to read.
- **FREE (D4).** Coop charges its customers per plan (projects and seats per
  project), never per call, so there is no meter and no `usage.consolidate`.
- **Category:** one new leaf, `team-collaboration`.
- **Fixtures are recorded, not synthetic.**
  - They come from a self-hosted Coop (github.com/coopwork-ai/coop, the same
    server that runs coopwork.ai) holding a two-person demo team.
  - The recorded URL is rewritten to the hosted endpoint.
  - The seat codes in them belong to that throwaway instance.

## Server side (already in Coop)

The connector relies on three server changes, all in
github.com/coopwork-ai/coop:

- `structuredContent` on the eight team tools.
- English replies from every tool.
- The `X-Coop-Client-Key` check, configured with
  `COOP_CLIENT_KEYS="Name:key,..."` in the server's environment.

A self-hosted Coop gets all three with the same release.

## Capabilities

- `coop-connector`.

## Non-goals

- Project creation, invitations and plans. These are account actions in the
  Coop panel, behind its own login.
- The file and command tools (D1).
- A per-call price. Coop has none.
