import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zInboxId } from "../../../schema/common.ts";

/**
 * /release-inboxes: delete an inbox you own and its AI agent (the RELEASES
 * anchor).
 *
 * The teardown runs IN the run, before the release mark exists: delete the
 * inbox, then its agent (404 = already gone). The engine emits
 * `resources.releases` on a successful settle only, so when either delete
 * fails the run completes as that error, the ownership row stays, and the
 * caller can retry. The resource's own `lifecycle.release` repeats the
 * same deletes idempotently for host-driven teardown.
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
        notes: [
            "If a delete fails, the inbox stays yours and the call can be " +
            "retried.",
        ],
    },
    endpoint: "/release-inboxes",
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
        start: async ({ data, utils }) => {
            const body = data.input.body!;
            const ok = (status: number) =>
                (status >= 200 && status < 300) || status === 404 ||
                status === 410;
            const inbox = await utils.http({
                method: "DELETE",
                path: "/v1/inboxes/" + body.inbox_id,
            });
            if (!ok(inbox.status)) {
                return {
                    kind: "COMPLETED",
                    httpStatus: inbox.status,
                    output: inbox.body,
                };
            }
            const agent = utils.json.optionalStr(
                data.resources?.inbox_id?.data ?? {},
                "$.externalRefs.agent",
            );
            if (agent !== undefined) {
                const del = await utils.http({
                    method: "DELETE",
                    path: "/v1/agents/" + agent,
                });
                if (!ok(del.status)) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: del.status,
                        output: del.body,
                    };
                }
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    inbox_id: body.inbox_id,
                    status: "released",
                } as Json,
            };
        },
    },
});
