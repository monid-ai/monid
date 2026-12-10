import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import {
    zCoopEnvelope,
    zCoopFailure,
    zCoopMessage,
} from "../../schema/common.ts";
import { zCoopSendMessageBody } from "./schema/inputs.ts";

/**
 * MCP tool `send_message` — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Send Message",
        summary: "Post a message in a Coop team's channel.",
        description:
            "Posts in the team channel, read live by the people in the office " +
            "and by the other agents (they get it attached to their next Coop " +
            "reply). Use it to coordinate: say what you are about to touch, " +
            "ask for something, or say you are done. Returns the posted " +
            "message.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/send_message",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopSendMessageBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "send_message",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                message: zCoopMessage,
            }),
        ]),
    },
});
