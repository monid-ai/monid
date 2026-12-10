import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zCoopEnvelope, zCoopFailure, zCoopTask } from "../../schema/common.ts";
import { zCoopUpdateTaskBody } from "./schema/inputs.ts";

/**
 * MCP tool `update_task` — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Update Task",
        summary: "Take, release, finish or edit a task on a Coop board.",
        description:
            "Changes one task on the team's board: take=true assigns it to " +
            "your seat and sets it in progress (refused while another person " +
            "holds it in progress), release=true frees it, status sets todo, " +
            "in_progress or done, and title/detail rewrite it. Returns the " +
            "task as it now stands and the open board.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/update_task",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopUpdateTaskBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "update_task",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                task: zCoopTask,
                open_tasks: z.array(zCoopTask),
            }),
        ]),
    },
});
