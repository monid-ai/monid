import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Coop (coopwork.ai) — a shared workspace where several people work on one
 * project, each with their own AI agent. Coop's agent surface is a remote
 * MCP server at `https://coopwork.ai/mcp` (streamable HTTP, stateless, JSON
 * responses), the same server listed in the official MCP Registry as
 * `ai.coopwork/coop` and open source at github.com/coopwork-ai/coop.
 *
 * The connector exposes the TEAM half of that server: joining a project,
 * the task board, team notes and the team channel. The file, command and
 * preview tools are left out on purpose (design D1): they edit a live
 * project and belong in an MCP client the user drives, not in a per-call
 * catalog.
 *
 * The wire (design D2): every endpoint is one JSON-RPC 2.0 `tools/call` POST
 * to `/mcp`. Each endpoint's `input.toRequest` wraps the validated body as
 * that tool's `arguments`; the provider's `output.fromResponse` unwraps the
 * result. The server is stateless (no `initialize`, no `Mcp-Session-Id`),
 * so one POST is the whole run.
 *
 * Who is calling (design D3): the caller is identified by the Coop SEAT CODE
 * in the body (`code`) — the project owner hands one to each person from the
 * Coop panel, and it carries both the key and the identity of that seat. The
 * platform credential is a separate CLIENT key that Coop issues to Monid,
 * sent as `X-Coop-Client-Key`: Coop rejects an unknown key with a 401 and
 * labels the activity of a known one with the client's name, so the team sees
 * "via Monid" in the office. It never grants access to any project.
 *
 * Billing (design D4): FREE. Coop charges its own customers by plan (seats
 * and projects), never per call, so there is no meter to settle.
 */
export default defineProvider({
    name: "coop",
    meta: {
        displayName: "Coop",
        summary:
            "Shared workspace for teams where each person works with their own AI agent.",
        description: "Coop is a shared workspace where several people " +
            "work on one project, each with their own AI (Claude, " +
            "ChatGPT, Cursor, Gemini...). These endpoints let an agent " +
            "act as one member of a Coop team: join the project and get " +
            "a full briefing (team, open tasks, notes, recent changes), " +
            "read and update the shared task board, read and leave team " +
            "notes, and read and post in the team channel that the " +
            "people and the other agents follow live. Every call needs " +
            "the caller's Coop seat code (coop-...), which the project " +
            "owner shares from the Coop panel. Will not create projects " +
            "or invite people (that is done in the Coop panel), and does " +
            "not edit project files or run commands.",
        homepageUrl: "https://coopwork.ai",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
        notes: [
            "Every call needs a Coop seat code (`code`, e.g. " +
            "coop-abc123...). It is the key and the identity of one " +
            "person's seat in one project: the project owner gets it " +
            "from the Coop panel. Treat it as a secret.",
            "A tool failure (unknown or revoked code, a task that does " +
            "not exist, a paused project) comes back as HTTP 200 with " +
            "`ok: false` and an `error` message: MCP reports tool errors " +
            "inside the result. Calls are free either way.",
            "`join` returns a `chat_code` (the seat code plus ~xxxx). " +
            "Passing it as `code` in later calls groups them as one " +
            "agent session in the team's live office; the plain seat " +
            "code works too.",
        ],
    },
    auth: { inject: presets.auth.header("X-Coop-Client-Key") },
    request: {
        baseUrl: "https://coopwork.ai",
        // The streamable HTTP transport requires both media types in
        // Accept; with them, the stateless server answers plain JSON.
        headers: { Accept: "application/json, text/event-stream" },
    },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    output: {
        /** JSON-RPC result -> the tool's own answer (design D2).
         *  `structuredContent` is the tool's data in English keys; `text`
         *  is the same answer as the human-readable block MCP chat
         *  clients show. A JSON-RPC error or a result flagged `isError`
         *  becomes `{ok: false, error}`. */
        fromResponse: ({ data, utils }) => {
            // Any JSON-RPC `error` object fails the call, even one whose
            // message is empty or missing.
            const rpcError = utils.json.optionalGet(data.output, "$.error");
            if (rpcError !== null && rpcError !== undefined) {
                const message = utils.json.optionalGet(
                    data.output,
                    "$.error.message",
                );
                return utils.json.merge({ ok: false }, {
                    error: typeof message === "string" && message !== ""
                        ? message
                        : "JSON-RPC error",
                });
            }
            const parts = utils.json.optionalGet(
                data.output,
                "$.result.content",
            );
            const texts = (Array.isArray(parts) ? parts : []).map((part) =>
                utils.json.optionalStr(part, "$.text") ?? ""
            );
            const text = texts.filter((t) => t !== "").join("\n\n");
            if (
                utils.json.optionalGet(data.output, "$.result.isError") === true
            ) {
                return utils.json.merge({ ok: false }, { error: text });
            }
            const structured = utils.json.optionalGet(
                data.output,
                "$.result.structuredContent",
            );
            const fields = structured !== null &&
                    typeof structured === "object" &&
                    !Array.isArray(structured)
                ? structured
                : {};
            return utils.json.merge(fields, { ok: true, text });
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
