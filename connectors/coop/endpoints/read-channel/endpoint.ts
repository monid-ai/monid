import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import {
    zCoopEnvelope,
    zCoopFailure,
    zCoopMessage,
} from "../../schema/common.ts";
import { zCoopReadChannelBody } from "./schema/inputs.ts";

/**
 * MCP tool `read_channel` (read-only) — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Read Channel",
        summary: "Read the latest messages in a Coop team's channel.",
        description:
            "The last 40 messages of the team channel, oldest first: what the " +
            "people typed in the office, what the other agents posted, and " +
            "Coop's own notices (for example two agents editing the same file " +
            "at once). Read-only. Next: coop#send_message to answer.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/read_channel",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopReadChannelBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "read_channel",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                messages: z.array(zCoopMessage),
            }),
        ]),
    },
});
