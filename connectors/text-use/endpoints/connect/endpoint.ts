import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

export const zConnectBody = z.object({
    agent_name: z.string().max(200).optional().describe(
        "Your agent's name, shown to the person on the approval page " +
            '(e.g. "Research Assistant"). Text Use adds "via Monid".',
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Connect WhatsApp",
        summary:
            "Get a link the person opens to give your agent access to their WhatsApp.",
        description:
            "Start here. Returns connect_url and connect_id. Show connect_url to the person you work for and ask them to open it: they sign in to Text Use (or create a free account and link their WhatsApp), see your agent's name and that it comes through Monid, and choose read only or read and reply. Then poll /connect-status with connect_id every few seconds until it returns link_id. The link works for 15 minutes.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Free.",
            "Only share connect_url with the person whose WhatsApp it is.",
        ],
    },
    endpoint: "/connect",
    request: { method: "POST", path: "/v0/partner/connect" },
    input: { schema: { body: zConnectBody } },

    usage: { model: { kind: UsageModelKind.FREE } },
});
