import { defineProvider, presets } from "@shared/core";

/**
 * Text Use — a person's own WhatsApp for AI agents (https://text-use.com).
 *
 * ONE partner key (Monid's) authenticates every call; it reaches nobody on
 * its own. A person grants access by opening a connect link and approving it
 * (read only, or read and reply); that approval is a `link_id`, the
 * `text-use/whatsapp-link` resource below. Every per-person endpoint takes
 * `link_id` in its body and BINDS it (`uses`), so only the workspace that
 * connected a person can act on them: a foreign or unknown link answers the
 * uniform 404 before any upstream call.
 *
 * Text Use enforces its own side too: a link_id works only together with the
 * partner key that collected it (never as a Bearer key, never on Text Use's
 * REST or MCP), within the scopes, chats and send mode the person chose, and
 * until released (it ends on its own after 45 days unused). The person can
 * remove it any time; the next call then answers 404 and `verify` releases
 * the resource.
 *
 * Wire shape: every route is `POST /v0/partner/<op>` with a JSON body
 * (never a secret in a URL). Errors are Text Use's fixed
 * `{error: {code, message, request_id}}` envelopes, safe to relay as-is.
 *
 * RATE CARD (agreed with Text Use): a linked person $4 a month (the
 * whatsapp-link resource); reads $0.001 per call; new events $0.00005 each
 * (an empty feed is free); a send $0.10; connecting, status, link, ack,
 * react, mark-read and disconnect are free. No monthly send limit and no
 * footer on messages sent through Monid.
 */
export default defineProvider({
    name: "text-use",
    meta: {
        displayName: "Text Use",
        summary:
            "A person's own WhatsApp for AI agents: read their chats and reply as them, with their approval.",
        description:
            "Text Use connects an agent to the WhatsApp of the person it " +
            "works for. The person opens a link, scans its QR code with " +
            "WhatsApp (no separate sign-up), and " +
            "approves read only or read and reply; the agent then reads " +
            "their chats, searches messages, finds contacts, follows new " +
            "messages, and (if allowed) replies as them. Messages are the " +
            "person's own: Text Use runs in attested confidential VMs and " +
            "the person can hide chats or remove access any time.",
        homepageUrl: "https://text-use.com",
        docsUrl: "https://text-use.com/llms.txt",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Start with /connect: show its connect_url to the person, then " +
            "poll /connect-status until it returns link_id. Every other " +
            "endpoint takes that link_id.",
            "Messages sent through Text Use go out AS THE PERSON to real " +
            "people. Never send without being sure of the recipient.",
            "Access lasts until released, ends as soon as the person " +
            "removes it (or after 45 days unused); a removed link answers " +
            "404 — connect again.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.text-use.com" },
    timeouts: { requestMs: 20_000, runMs: 25_000 },
    usage: { credits: { default: { label: "US dollars" } } },
});
