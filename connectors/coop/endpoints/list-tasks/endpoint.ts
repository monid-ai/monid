import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zCoopEnvelope, zCoopFailure, zCoopTask } from "../../schema/common.ts";
import { zCoopListTasksBody } from "./schema/inputs.ts";

/**
 * MCP tool `list_tasks` (read-only) — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop List Tasks",
        summary: "Read a Coop team's task board.",
        description:
            "The team's shared task board: every open task with its status " +
            "(todo or in_progress), who holds it and its detail, in-progress " +
            "first. all=true adds the finished ones. Read-only. Next: " +
            "coop#update_task with take=true before starting one, or " +
            "coop#add_task.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/list_tasks",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopListTasksBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "list_tasks",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                tasks: z.array(zCoopTask),
            }),
        ]),
    },
});
