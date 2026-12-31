import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zSiteBody } from "../../schema/common.ts";

/** Stops the rent. `POST /release` upstream is the resource lifecycle's job. */
export default defineEndpoint({
    meta: {
        displayName: "Release Hosted Page",
        summary: "Stop renewing a hosted page or app; stays online until " +
            "paidUntil; free.",
        description:
            "Stop monthly renewal for a hosted website, form page, or " +
            "full web app owned by your workspace by passing its " +
            "'siteId'. Monthly billing stops immediately; the page " +
            "stays online until the end of the month already paid for " +
            "('paidUntil'), then goes offline.",
        notes: [
            "Free to call. The month already paid for is kept and not " +
            "refunded; the page stays online until paidUntil.",
            "To take a page offline before paidUntil, call /update with " +
            "offline set to true as well (up to a minute to show).",
            "A domain on the page is released with it. Unspent page " +
            "balance is lost, so spend or claim it first.",
            "Export any needed form answers with /answers before the " +
            "page goes offline; an ended page and its saved data are " +
            "permanently deleted 30 days after going offline.",
            "While a released page stays online until paidUntil, you " +
            "can still read /answers, take it down early with /update " +
            "(offline: true), or claim it with claimUrl. Other calls, " +
            "including /get, return 410 ended.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/release",
    request: { method: "POST", path: "/api/v3/pages/release" },
    input: { schema: { body: zSiteBody } },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: { releases: [{ id: "kavela/page", key: "$.body.siteId" }] },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ data }) => {
            const body = data.input.body!;
            // Only an answer: the resource's own release runs at the end of
            // the paid month.
            return await Promise.resolve({
                kind: "COMPLETED" as const,
                httpStatus: 202,
                output: {
                    siteId: body.siteId,
                    status: "release_requested",
                    note: "Renewals stopped. The page stays online until " +
                        "the month already paid for ends.",
                } as Json,
            });
        },
    },
});
