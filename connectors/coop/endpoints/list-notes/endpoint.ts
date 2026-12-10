import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zCoopEnvelope, zCoopFailure, zCoopNote } from "../../schema/common.ts";
import { zCoopListNotesBody } from "./schema/inputs.ts";

/**
 * MCP tool `list_notes` (read-only) — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop List Notes",
        summary:
            "Read a Coop team's notes: decisions, warnings, ideas and to-dos.",
        description:
            "The team's notes, newest first (up to 60): each with its type " +
            "(decision, warning, idea, todo, note), a plain-language title, " +
            "the detail, the author and the date. This is where a team keeps " +
            "what was decided and what to watch out for. Read-only.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/list_notes",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopListNotesBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "list_notes",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                notes: z.array(zCoopNote),
            }),
        ]),
    },
});
