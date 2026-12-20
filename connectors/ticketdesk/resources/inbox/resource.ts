import { z } from "zod";
import { defineResource, resourceUsage } from "@shared/core";
import { zInboxId } from "../../schema/common.ts";

/**
 * ticketdesk/inbox: a Ticketdesk email inbox (`<alias>@e.ticketdesk.ai`)
 * owned by one workspace, with its own AI agent answering new emails.
 *
 * USAGE: free to hold. `resourceUsage.free()` is the $0 monthly line that
 * keeps the host's clock (verify before each boundary, release on
 * teardown) without charging. Replies are billed per call on
 * /send-replies instead.
 *
 * The AI agent is an INTERNAL pointer (`externalRefs.agent`): created with
 * the inbox, deleted with it, never in user input.
 */
export default defineResource({
    slug: "inbox",
    meta: {
        displayName: "Support Inbox",
        summary:
            "An email inbox at <alias>@e.ticketdesk.ai whose emails become tickets, answered by its own AI agent.",
        description:
            "A Ticketdesk email inbox owned by this workspace. Every " +
            "email sent to its address becomes a support ticket, and its " +
            "AI agent replies to new emails automatically. Free to hold; " +
            "release any time.",
        docsUrl: "https://ticketdesk.ai/docs/api",
    },
    data: z.strictObject({
        /** Full address, `<alias>@e.ticketdesk.ai`. */
        email: z.string().min(1),
        name: z.string().min(1),
        externalRefs: z.strictObject({
            agent: z.string().min(1),
        }).optional(),
    }),
    inputs: {
        create: z.object({
            name: z.string().min(1).max(60),
            alias: z.string().min(2).max(60),
        }),
        release: z.object({ inbox_id: zInboxId }),
    },
    usage: resourceUsage.free(),
    lifecycle: {
        /**
         * `GET /v1/inboxes/{id}`: 404 means the inbox is gone upstream
         * (inactive, the host releases the row). Any other non-2xx throws
         * so the host retries instead of concluding from a flaky read.
         */
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "GET",
                path: "/v1/inboxes/" + data.resource.externalId,
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "http_404" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "ticketdesk inbox verify failed with HTTP " + res.status,
                );
            }
            return { active: true };
        },
        /**
         * `DELETE /v1/inboxes/{id}`, then the inbox's own AI agent. 404 on
         * either is success (already gone). Any other failure throws so
         * the release re-runs instead of leaving an orphan behind.
         */
        release: async ({ data, utils }) => {
            const gone = (status: number) => status === 404 || status === 410;
            const del = await utils.http({
                method: "DELETE",
                path: "/v1/inboxes/" + data.resource.externalId,
            });
            if (!(del.status >= 200 && del.status < 300) && !gone(del.status)) {
                throw new Error(
                    "ticketdesk inbox delete failed with HTTP " + del.status,
                );
            }
            const agent = data.resource.data.externalRefs?.agent;
            if (agent !== undefined) {
                const delAgent = await utils.http({
                    method: "DELETE",
                    path: "/v1/agents/" + agent,
                });
                if (
                    !(delAgent.status >= 200 && delAgent.status < 300) &&
                    !gone(delAgent.status)
                ) {
                    throw new Error(
                        "ticketdesk agent delete failed with HTTP " +
                            delAgent.status + " on inbox release",
                    );
                }
            }
            return { released: true };
        },
        /**
         * Re-read the inbox; name and address carry forward on a degraded
         * read. The agent pointer is AUTHORITATIVE from upstream: an inbox
         * that no longer names an agent clears it.
         */
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "GET",
                path: "/v1/inboxes/" + data.resource.externalId,
            });
            if (res.status === 404) return { active: false };
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "ticketdesk inbox refresh failed with HTTP " + res.status,
                );
            }
            // agent_id is nullable upstream: read raw, keep only a number
            const rawAgent = $.optionalGet(res.body, "$.agent_id");
            const agent = typeof rawAgent === "number" ? rawAgent : undefined;
            return {
                active: true,
                patch: {
                    email: $.optionalStr(res.body, "$.email") ??
                        data.resource.data.email,
                    name: $.optionalStr(res.body, "$.name") ??
                        data.resource.data.name,
                    ...(agent !== undefined
                        ? { externalRefs: { agent: String(agent) } }
                        : {}),
                },
            };
        },
    },
});
