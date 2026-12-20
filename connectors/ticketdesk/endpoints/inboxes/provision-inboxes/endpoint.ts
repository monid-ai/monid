import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

/**
 * /provision-inboxes: create an email inbox with its own AI agent
 * (upstream `POST /v1/inboxes`), the CREATES anchor of `ticketdesk/inbox`.
 *
 * start runs a 3-call saga ordered so that only ONE step can strand
 * anything:
 *   1. `POST /v1/agents`: the inbox's own AI agent;
 *   2. `POST /v1/inboxes` with that `agent_id`. Once this succeeds the
 *      inbox is seeded and owned, and its release deletes the agent too;
 *   3. `PUT /v1/automations/{agent_id}`: an enabled `ai_response`
 *      automation (what Ticketdesk's own MCP `create_inbox` sets up). A
 *      failure here DEGRADES: the inbox is still provisioned, with
 *      `ai_replies: false`.
 * Step 2 is the only window. A rejected create deletes the agent (bounded
 * retries). A create that THROWS is ambiguous: start reconciles against
 * the newest inboxes (the new agent_id is unique), completes as success
 * if the inbox exists, else deletes the agent, then rethrows the original
 * error. An agent that still cannot be deleted is logged at error level
 * with its id: a failed run has no state to persist it in.
 */
export const zProvisionInboxBody = z.object({
    name: z.string().min(1).max(60).regex(/\S/).describe(
        "Inbox name shown to customers and in the help desk, usually the " +
            "company or team, e.g. 'Acme Support'.",
    ),
    alias: z.string().min(2).max(60).regex(/^[a-zA-Z0-9._-]+$/)
        .describe(
            "The address alias, the part before @e.ticketdesk.ai, e.g. " +
                "'acme-support'. Letters, numbers, dots, dashes, " +
                "underscores. Must be unused.",
        ),
    prefix: z.string().max(10).regex(/^\S*$/).optional().describe(
        "Optional ticket subject prefix, e.g. 'ACME'.",
    ),
    instructions: z.string().min(1).max(8192).regex(/\S/).optional().describe(
        "The AI agent's system prompt: who it speaks for, tone, what to " +
            "escalate. Omit for a friendly default support persona for " +
            "'name'.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Provision Support Inbox",
        summary:
            "Create an email inbox at <alias>@e.ticketdesk.ai with its own AI agent; free to hold.",
        description: "Create a support email inbox for your workspace at " +
            "<alias>@e.ticketdesk.ai. Every email sent to it becomes a " +
            "ticket, and a new AI agent (with your 'instructions' as its " +
            "prompt) replies to the first email of each ticket " +
            "automatically. Returns the inbox_id that every ticket " +
            "endpoint takes. Free; release any time via /release-inboxes.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
        notes: [
            "The alias must be unused across Ticketdesk; a taken alias " +
            "fails with 400 and nothing is created.",
            "To see the inboxes you already own, use /list-inboxes.",
        ],
    },
    endpoint: "/provision-inboxes",
    request: { method: "POST", path: "/inboxes" },
    input: { schema: { body: zProvisionInboxBody } },
    resources: {
        provisions: [{
            id: "ticketdesk/inbox",
            /** PURE, on the RAW settle body. A 2xx without a readable
             *  inbox_id throws (PROVISION_CONSTRUCT: the host alarms). */
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const out = data.output;
                const id = $.optionalNum(out, "$.inbox_id");
                if (id === undefined) {
                    throw new Error(
                        "ticketdesk returned success but no readable inbox_id",
                    );
                }
                const email = $.optionalStr(out, "$.email") ?? String(id);
                const rawAgent = $.optionalGet(out, "$.agent_id");
                return {
                    resource: "ticketdesk/inbox",
                    externalId: String(id),
                    identifier: email,
                    data: {
                        email,
                        name: $.optionalStr(out, "$.name") ?? email,
                        ...(typeof rawAgent === "number"
                            ? { externalRefs: { agent: String(rawAgent) } }
                            : {}),
                    },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const alias = body.alias.toLowerCase();

            // 1. the inbox's own AI agent
            const agent = await utils.http({
                method: "POST",
                path: "/v1/agents",
                body: {
                    name: (body.name + " AI").slice(0, 60),
                    prompt: body.instructions ??
                        "You are the friendly customer support assistant " +
                            "for " + body.name + ". Answer customer " +
                            "questions clearly and concisely, using the " +
                            "knowledge base when it has the answer. If you " +
                            "don't know something specific about " +
                            body.name + ", don't guess: say you'll pass " +
                            "the question to the team.",
                },
            });
            if (agent.status < 200 || agent.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: agent.status,
                    output: agent.body,
                };
            }
            const agentId = $.optionalNum(agent.body, "$.agent_id");
            if (agentId === undefined) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: agent.status,
                    output: {
                        code: "malformed_agent",
                        message: "Ticketdesk agent response had no agent_id",
                    } as Json,
                };
            }

            // bounded retries; an agent that still exists after them is
            // the alarm (error log), never a masked original outcome
            const deleteAgent = async () => {
                for (let attempt = 1; attempt <= 3; attempt++) {
                    try {
                        const del = await utils.http({
                            method: "DELETE",
                            path: "/v1/agents/" + agentId,
                        });
                        if (
                            (del.status >= 200 && del.status < 300) ||
                            del.status === 404
                        ) {
                            return;
                        }
                    } catch (_cleanupError) {
                        // transient: retried below
                    }
                    if (attempt < 3) await utils.sleep(attempt * 1000);
                }
                logger.error(
                    "ticketdesk orphan agent: delete it manually",
                    { agentId },
                );
            };

            // 2. the inbox, answered by the new agent
            let inbox;
            try {
                inbox = await utils.http({
                    method: "POST",
                    path: "/v1/inboxes",
                    body: {
                        name: body.name,
                        email: alias,
                        agent_id: agentId,
                        ...(body.prefix !== undefined
                            ? { prefix: body.prefix }
                            : {}),
                    },
                });
            } catch (createError) {
                // AMBIGUOUS: the create may have committed upstream
                let found: Json | undefined;
                let conclusive = false;
                try {
                    const newest = await utils.http({
                        method: "GET",
                        path: "/v1/inboxes",
                        queryParams: { limit: "20" },
                    });
                    if (newest.status === 404) {
                        conclusive = true;
                    } else if (newest.status >= 200 && newest.status < 300) {
                        conclusive = true;
                        const rows = $.optionalGet(newest.body, "$.result");
                        found = (Array.isArray(rows) ? rows : []).find(
                            (row) =>
                                $.optionalGet(row, "$.agent_id") === agentId,
                        );
                    }
                } catch (_reconcileError) {
                    conclusive = false;
                }
                if (found !== undefined) {
                    // it committed: continue as a created inbox
                    inbox = { status: 200, body: found };
                } else {
                    if (conclusive) {
                        await deleteAgent();
                    } else {
                        logger.error(
                            "ticketdesk inbox create outcome unknown; " +
                                "agent kept",
                            { agentId, alias },
                        );
                    }
                    throw createError;
                }
            }
            if (inbox.status < 200 || inbox.status >= 300) {
                await deleteAgent();
                return {
                    kind: "COMPLETED",
                    httpStatus: inbox.status,
                    output: inbox.body,
                };
            }

            // 3. AI replies on. The inbox exists now: never fail from here
            let aiReplies = false;
            try {
                const automation = await utils.http({
                    method: "PUT",
                    path: "/v1/automations/" + agentId,
                    body: {
                        type: "ai_response",
                        is_enabled: true,
                        config: {
                            reply_mode: "first",
                            prompt: "Write a professional and helpful email " +
                                "response to this customer support ticket.",
                            delay: { from: 0, to: 0 },
                        },
                    },
                });
                aiReplies = automation.status >= 200 &&
                    automation.status < 300;
            } catch (_automationError) {
                aiReplies = false;
            }
            if (!aiReplies) {
                logger.warn(
                    "ticketdesk inbox provisioned without AI replies",
                    { agentId },
                );
            }
            return {
                kind: "COMPLETED",
                httpStatus: inbox.status,
                output: $.merge(inbox.body, { ai_replies: aiReplies }),
            };
        },
    },
});
