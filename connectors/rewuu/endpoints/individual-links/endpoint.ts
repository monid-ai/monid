import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zIndividualLinksQuery } from "../../schema/common.ts";

/** GET /individual-links — up to three current links for testing. */
export default defineEndpoint({
    meta: {
        displayName: "List Individual Links",
        summary: "List up to three current links for testing a " +
            "subscription.",
        description: "Up to three current individual links, newest first, " +
            "optionally narrowed to one form. Each row carries the stable " +
            "notice id and the same fields as a `link.ready` notice: " +
            "`link`, `expires_at`, `product`, `form` (id and name) and " +
            "`event` (id, type and references). Useful for testing a " +
            "webhook or request subscription. Needs `events:write`.",
        docsUrl: "https://rewuu.com/docs/api#webhooks",
        categories: ["customer-feedback"],
        notes: [
            "An empty `data` array means no link is current; send an event " +
            "first.",
            "The rows carry no email or phone.",
        ],
    },
    endpoint: "/individual-links",
    request: { method: "GET", path: "/individual-links" },
    input: { schema: { queryParams: zIndividualLinksQuery } },
});
