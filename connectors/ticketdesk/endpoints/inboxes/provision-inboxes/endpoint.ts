import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

/**
 * /provision-inboxes: create an email inbox with its own AI agent
 * (upstream `POST /v1/inboxes`), the CREATES anchor of `ticketdesk/inbox`.
 *
 * start runs a 3-call saga, AGENT FIRST so nothing customer-facing exists
 * until the inbox is the last step:
 *   1. `POST /v1/agents`: the inbox's own AI agent;
 *   2. `PUT /v1/automations/{agent_id}`: an enabled `ai_response`
 *      automation, so the agent answers the first email of every ticket
 *      (the same setup Ticketdesk's own MCP `create_inbox` performs);
 *   3. `POST /v1/inboxes` with that `agent_id`.
 * A failure at step 2 or 3 deletes the agent (best effort) and completes
 * as the vendor's error, as data: no inbox, no seed, no charge.
 */
export const zProvisionInboxBody = z.object({
    name: z.string().trim().min(1).max(60).describe(
        "Inbox name shown to customers and in the help desk, usually the " +
            "company or team, e.g. 'Acme Support'.",
    ),
    alias: z.string().trim().min(2).max(60).regex(/^[a-zA-Z0-9._-]+$/)
        .describe(
            "The address alias, the part before @e.ticketdesk.ai, e.g. " +
                "'acme-support'. Letters, numbers, dots, dashes, " +
                "underscores. Must be unused.",
        ),
    prefix: z.string().trim().max(10).optional().describe(
        "Optional ticket subject prefix, e.g. 'ACME'.",
    ),
    instructions: z.string().trim().min(1).max(8192).optional().describe(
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
            const fail = (status: number, output: Json) => ({
                kind: "COMPLETED" as const,
                httpStatus: status,
                output,
            });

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
            const agentId = $.optionalNum(agent.body, "$.agent_id");
            if (agent.status < 200 || agent.status >= 300) {
                return fail(agent.status, agent.body);
            }
            if (agentId === undefined) {
                return fail(502, {
                    code: "malformed_agent",
                    message: "Ticketdesk agent response had no agent_id",
                } as Json);
            }

            // best-effort cleanup: never masks the original outcome
            const deleteAgent = async () => {
                try {
                    const del = await utils.http({
                        method: "DELETE",
                        path: "/v1/agents/" + agentId,
                    });
                    if (
                        !(del.status >= 200 && del.status < 300) &&
                        del.status !== 404
                    ) {
                        logger.warn("orphan agent cleanup failed", {
                            agentId,
                            status: del.status,
                        });
                    }
                } catch (cleanupError) {
                    logger.warn("orphan agent cleanup threw", {
                        agentId,
                        error: String(cleanupError),
                    });
                }
            };

            // 2. AI replies on: answer the first email of each ticket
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
            if (automation.status < 200 || automation.status >= 300) {
                await deleteAgent();
                return fail(automation.status, automation.body);
            }

            // 3. the inbox itself, answered by the new agent
            const inbox = await utils.http({
                method: "POST",
                path: "/v1/inboxes",
                body: {
                    name: body.name,
                    email: body.alias.toLowerCase(),
                    agent_id: agentId,
                    ...(body.prefix !== undefined
                        ? { prefix: body.prefix }
                        : {}),
                },
            });
            if (inbox.status < 200 || inbox.status >= 300) {
                await deleteAgent();
                return fail(inbox.status, inbox.body);
            }
            return {
                kind: "COMPLETED",
                httpStatus: inbox.status,
                output: $.merge(inbox.body, { ai_replies: true }),
            };
        },
    },
});
