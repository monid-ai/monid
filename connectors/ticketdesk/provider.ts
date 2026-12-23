import { defineProvider, type Json, presets } from "@shared/core";

/**
 * Ticketdesk AI (https://ticketdesk.ai): an AI help desk with email
 * inboxes for AI agents, ticketing, and AI replies. Bearer-key REST at
 * `https://api.ticketdesk.ai/v1`
 * (https://ticketdesk.ai/docs/api-keys).
 *
 * POOLED TENANCY. The key resolves to ONE Ticketdesk account that Monid
 * operates for every workspace, and every upstream list (`GET /tickets`,
 * `GET /inboxes`, `GET /activities`) returns the whole account. So the
 * connector is built on the saperly resource model:
 *   - an INBOX is the owned resource (`ticketdesk/inbox`): an address at
 *     `<alias>@e.ticketdesk.ai` with its own AI agent;
 *   - every ticket-scoped endpoint is gated on an owned `inbox_id`, and
 *     the fetched ticket must BELONG to that inbox (the pair check on
 *     `$.inbox.inbox_id`). Foreign, unknown, and mismatched ids all
 *     answer the same 404 as data;
 *   - the inbox list is served from `utils.resources.owned`, never from
 *     `GET /inboxes`;
 *   - the ticket list sends ONLY whitelisted query params, because
 *     Ticketdesk turns unknown query keys into column filters, and
 *     `joinOperator=or` would OR the inbox filter away. Rows are
 *     re-checked against the inbox anyway.
 *
 * RATE CARD: inboxes are free to hold (a $0 monthly line keeps the
 * resource clock). Sending a reply to a customer is $0.01 per call;
 * every read, note, state change, and ticket creation is free.
 *
 * INTERNAL-KEY STRIP: `account_id` names the shared Monid account and an
 * agent's `api_key` is a BYO model key; neither reaches users, on
 * success or error bodies.
 */
const stripTicketdeskInternalKeys = (
    { data, utils }: {
        data: { output: Json };
        utils: { json: { omit(value: Json, keys: string[]): Json } };
    },
): Json =>
    utils.json.omit(data.output, [
        "account_id",
        "api_key",
        "idempotency_key",
    ]);

export default defineProvider({
    name: "ticketdesk",
    meta: {
        displayName: "Ticketdesk AI",
        summary:
            "Email inboxes for AI agents with ticketing and AI replies: read tickets, reply to customers, close them.",
        description:
            "Ticketdesk AI is an AI help desk. Provision an email inbox " +
            "at <alias>@e.ticketdesk.ai for your workspace: every email " +
            "sent to it becomes a support ticket, and the inbox's own AI " +
            "agent answers new emails automatically. Then list and read " +
            "tickets with their full conversation, reply to customers by " +
            "email, add internal notes, open new tickets, and close or " +
            "reopen them. Inboxes are free to hold; replies are $0.01 " +
            "each, everything else is free.",
        homepageUrl: "https://ticketdesk.ai",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
        notes: [
            "Inboxes are OWNED RESOURCES: ticket endpoints only operate " +
            "on tickets in an inbox this workspace provisioned. A " +
            "foreign or unknown inbox or ticket id is a uniform 404.",
            "Customers can forward an existing support address (e.g. " +
            "support@their-domain) to the inbox address so those emails " +
            "become tickets too.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.ticketdesk.ai/v1" },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        fromResponse: stripTicketdeskInternalKeys,
        fromError: stripTicketdeskInternalKeys,
    },
});
