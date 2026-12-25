import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zCoopEnvelope, zCoopFailure, zCoopNote } from "../../schema/common.ts";
import { zCoopAddNoteBody } from "./schema/inputs.ts";

/**
 * MCP tool `add_note` — one JSON-RPC `tools/call` POST to
 * `/mcp`. PUBLIC identity is the tool name (design D2): the wire path is
 * transport plumbing shared by every Coop endpoint.
 */
export default defineEndpoint({
    meta: {
        displayName: "Coop Add Note",
        summary:
            "Leave a note for a Coop team: a decision, warning, idea or to-do.",
        description:
            "Leaves a note on the team's board. People read it in the Coop " +
            "panel, so the title is one short plain-language sentence (3-90 " +
            "characters, no jargon) and the technical part goes in `detail`. " +
            "Returns the new note and the team's notes. A project holds up to " +
            "300 notes.",
        docsUrl: "https://github.com/coopwork-ai/coop#connect-your-ai",
        categories: ["team-collaboration"],
    },
    endpoint: "/add_note",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCoopAddNoteBody },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name: "add_note", arguments: data.input.body ?? {} },
            },
        }),
    },
    output: {
        schema: z.union([
            zCoopFailure,
            zCoopEnvelope.extend({
                note: zCoopNote,
                notes: z.array(zCoopNote),
            }),
        ]),
    },
});
