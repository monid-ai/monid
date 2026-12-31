import { defineProvider, presets } from "@shared/core";

/**
 * Kavela (kavela.ai) hosts what an agent made: a page, a built site, or a
 * page with a form. JSON over HTTPS against
 * `https://mcp.kavela.ai/api/v3/pages`, every call a POST, Bearer auth with
 * a `kav_` workspace key.
 *
 * OWNERSHIP: every page is a workspace-owned resource (`kavela/page`), sent
 * with `renews: true`. Kavela keeps such a page, and bills it by the month,
 * until `POST /release`; it answers for any page of this key, so the
 * ownership gate here is what keeps one buyer's page from another.
 *
 * BILLING, in US dollars, from https://docs.kavela.ai/docs/pages-api
 * (checked 2026-12-31): publishing is the first month (0.20, or 1.20 with a
 * form) and rent is the same again each month. A full app is 4.49 to publish,
 * then 1.20 a month. A page can also buy a balance (1 for 1), traffic (1.50
 * per 100,000 requests) and a domain (5.00 a month). Every other call is free.
 * A refused call is a non-2xx answer and costs nothing. `Idempotency-Key`
 * is the run id: a retried run gets the first answer, one charge.
 */
export default defineProvider({
    name: "kavela",
    meta: {
        displayName: "Kavela",
        summary: "Publish and host live HTML pages, form pages, and " +
            "multi-user web apps on HTTPS.",
        description: "Kavela lets agents deploy, host, and manage live HTML " +
            "pages ($0.20/mo), form pages with /_submit ($1.20/mo), " +
            "and multi-user web apps ($4.49 first month, $1.20/mo) " +
            "with sign-in, saved tables, server routes, live rooms, " +
            "WhatsApp, PayNow/Stripe payments, and AI assistants. " +
            "Manage data, settings, secrets, and rollbacks free with " +
            "/manage, fund AI and rooms with /credits ($1 for $1), add " +
            "requests with /traffic ($1.50/100k), and connect custom " +
            "domains with /domain ($5/mo).",
        homepageUrl: "https://kavela.ai",
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    request: { baseUrl: "https://mcp.kavela.ai" },
    auth: { inject: presets.auth.bearer() },
    usage: { credits: { default: { label: "US dollars" } } },
});
