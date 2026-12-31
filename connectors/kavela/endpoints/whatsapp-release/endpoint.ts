import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zWhatsappIdBody } from "../../schema/common.ts";

/** Stops the agent's rent. `POST /whatsapp-release` upstream is the resource
 *  lifecycle's job. */
export default defineEndpoint({
    meta: {
        displayName: "Stop WhatsApp AI Agent",
        summary: "Stop renewing a live WhatsApp AI agent; reverts to test " +
            "phones after paidUntil; free.",
        description:
            "Stop the $15/month renewal for a live WhatsApp AI agent on " +
            "a hosted Kavela app by passing its 'whatsappId'. Free to " +
            "call. The agent keeps answering real customers on the " +
            "shop's own WhatsApp until the end of the paid month " +
            "('paidUntil'), then reverts to answering only the owner's " +
            "test phones. The app itself stays online.",
        notes: [
            "Releasing or claiming the app also ends the WhatsApp " +
            "renewal after the paid month.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/whatsapp-release",
    request: { method: "POST", path: "/api/v3/pages/whatsapp-release" },
    input: { schema: { body: zWhatsappIdBody } },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: {
        releases: [{ id: "kavela/whatsapp", key: "$.body.whatsappId" }],
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ data }) => {
            const body = data.input.body!;
            return await Promise.resolve({
                kind: "COMPLETED" as const,
                httpStatus: 202,
                output: {
                    whatsappId: body.whatsappId,
                    status: "release_requested",
                } as Json,
            });
        },
    },
});
