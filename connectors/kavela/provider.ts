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
 * BILLING, in US dollars: publishing is the first month (0.20, or 1.20 with
 * a form) and rent is the same again each month. A full app is 4.49 to
 * publish, then 1.20 a month. Every other call is free.
 * A refused call is a non-2xx answer and costs nothing. `Idempotency-Key`
 * is the run id: a retried run gets the first answer, one page, one charge.
 */
export default defineProvider({
    name: "kavela",
    meta: {
        displayName: "Kavela",
        summary: "Publish and host live HTML pages, form pages, and " +
            "multi-user web apps on HTTPS.",
        description: "Kavela lets agents deploy, publish, and host live HTML " +
            "pages, multi-file static websites, landing pages, " +
            "interactive reports, dashboards, waitlists, RSVPs, " +
            "surveys, and multi-user web apps (sign-in, saved database " +
            "tables, server routes, optional in-app AI assistant) at " +
            "shareable HTTPS URLs in about 10 seconds. Everything is " +
            "provisioned as a workspace-owned resource billed from " +
            "your Monid balance: static pages are $0.20 for the first " +
            "month then $0.20/month, form pages are $1.20 for the " +
            "first month then $1.20/month, and full web apps are $4.49 " +
            "for the first month then $1.20/month. Updates (up to " +
            "50/day), rollbacks (last 10 versions), answer reads, and " +
            "release are free.",
        homepageUrl: "https://kavela.ai",
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    request: { baseUrl: "https://mcp.kavela.ai" },
    auth: { inject: presets.auth.bearer() },
    usage: { credits: { default: { label: "US dollars" } } },
});
