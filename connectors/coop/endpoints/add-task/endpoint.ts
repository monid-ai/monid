import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zCoopEnvelope, zCoopFailure, zCoopTask } from "../../schema/common.ts";
import { zCoopAddTaskBody } from "./schema/inputs.ts";

/**
 * MCP tool `add_task` — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Add Task",
        summary: "Add a task to a Coop team's board.",
        description:
            "Adds a task to the team's shared board, where the people see it " +
            "in the Coop panel. Write the title as a short plain-language " +
            "sentence; put technical detail in `detail`. assign_to_me=true " +
            "gives it to your seat and sets it in progress. Returns the new " +
            "task and the open board. A project holds up to 500 tasks.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/add_task",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopAddTaskBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name: "add_task", arguments: data.input.body ?? {} },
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
