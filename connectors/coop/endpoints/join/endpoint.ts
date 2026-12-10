import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import {
    zCoopEnvelope,
    zCoopFailure,
    zCoopNote,
    zCoopTask,
} from "../../schema/common.ts";
import { zCoopJoinBody } from "./schema/inputs.ts";

/**
 * MCP tool `join` — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Join Project",
        summary:
            "Join a Coop project as your seat and get the full team briefing.",
        description:
            "First call for a Coop project. Returns the project, the team " +
            "(who is in it, which AI each person uses, when they were last " +
            "seen), the open tasks, the team notes and the plan, plus a " +
            "readable briefing in `text` that also lists recent changes, file " +
            "reservations and the project's files. Marks your seat as " +
            "connected in the team's live office. Returns a `chat_code` to " +
            "reuse as `code` in later calls. Next: coop#list_tasks, " +
            "coop#read_channel.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/join",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopJoinBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name: "join", arguments: data.input.body ?? {} },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                project: z.looseObject({
                    id: z.string(),
                    name: z.string(),
                    preview_url: z.string().describe(
                        "Where the project's website preview is served.",
                    ),
                }),
                you: z.looseObject({
                    name: z.string(),
                    role: z.enum(["owner", "member"]),
                }),
                chat_code: z.string().describe(
                    "Your seat code plus ~xxxx; pass it as `code` from now on.",
                ),
                team: z.array(z.looseObject({
                    name: z.string(),
                    role: z.enum(["owner", "member"]),
                    you: z.boolean(),
                    ai: z.string().nullable(),
                    last_seen: z.string().nullable(),
                })),
                open_tasks: z.array(zCoopTask),
                notes: z.array(zCoopNote),
                plan: z.looseObject({
                    name: z.string(),
                    people_per_project: z.number().int(),
                }),
            }),
        ]),
    },
});
