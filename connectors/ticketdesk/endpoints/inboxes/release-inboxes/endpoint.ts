import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInboxId } from "../../../schema/common.ts";

/**
 * /release-inboxes: give up an inbox you own (the RELEASES anchor).
 *
 * The run makes NO upstream call: the RELEASES binding pre-gates
 * ownership, and a success settle emits `resources.releases = [target]`.
 * The HOST then runs the resource's `lifecycle.release` once, which
 * deletes the inbox and its AI agent upstream.
 */
export const zReleaseInboxBody = z.object({
    inbox_id: zInboxId,
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Release Support Inbox",
        summary:
            "Delete an inbox you own and its AI agent; its address stops receiving email.",
        description:
            "Release an inbox you own. Ticketdesk deletes the inbox and " +
            "its AI agent, and the address stops turning emails into " +
            "tickets. Read or export any tickets you need first.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/release-inboxes",
    /** The real upstream route: documentation only. start never calls
     *  it; the host's teardown does, through the resource doc. */
    request: { method: "DELETE", path: "/inboxes/{id}" },
    input: {
        schema: { body: zReleaseInboxBody },
        toRequest: ({ data }) => ({
            ...data.input,
            pathParams: {
                id: String(
                    (data.input.body as Record<string, unknown>).inbox_id,
                ),
            },
        }),
    },
    resources: {
        releases: [{ id: "ticketdesk/inbox", key: "$.body.inbox_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** LOCAL ack: the release itself is the settle mark's job. */
        // deno-lint-ignore require-await
        start: async ({ data }) => ({
            kind: "COMPLETED",
            httpStatus: 202,
            output: {
                inbox_id: (data.input.body as Record<string, unknown>)
                    .inbox_id as string,
                status: "release_requested",
                note: "The inbox and its AI agent are being deleted.",
            },
        }),
    },
});
