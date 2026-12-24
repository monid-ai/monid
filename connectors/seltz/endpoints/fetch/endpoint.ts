import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSeltzFetchBody } from "./schema/inputs.ts";

/**
 * POST /v1/fetch — clean Markdown for known URLs.
 *
 * Billed per URL whose result has `status: "ok"`; a failed URL arrives
 * inside the 200 as `status: "error"` and is free
 * (https://docs.seltz.ai/fetch/reference).
 */
export default defineEndpoint({
    meta: {
        displayName: "Seltz Fetch",
        summary: "Clean Markdown for up to 20 known URLs per call.",
        description: "Read web pages you already have the URLs of. Returns " +
            "each page's main content as Markdown, with navigation, " +
            "footers and ads removed. Takes 1 to 20 URLs per call, " +
            "fetched concurrently, and reads HTML, plain text and PDF. " +
            "By default a stored copy of any age may be returned; set " +
            "max_age_seconds to limit its age, or 0 to read every page " +
            "live. Each URL has its own result: check status, since one " +
            "failed page does not fail the others. Will not: log in, click " +
            "through pages, crawl a site, or read images and other binary " +
            "files. Next: seltz#v1/search when you do not have URLs yet.",
        docsUrl: "https://docs.seltz.ai/api-reference/fetch",
        categories: ["web-scraping"],
        notes: [
            "$0.001 per URL returned with status ok. URLs that come back " +
            "with status error are free.",
            "A page whose origin answers 404 is still status ok, with " +
            "http_status_code 404, and is billed.",
            "Match results on requested_url. Duplicate URLs in one call " +
            "are rejected.",
        ],
    },
    request: { method: "POST", path: "/v1/fetch" },
    input: {
        schema: {
            body: zSeltzFetchBody.extend({
                urls: zSeltzFetchBody.shape.urls.min(1).max(20),
                max_age_seconds: zSeltzFetchBody.shape.max_age_seconds
                    .unwrap().min(0).optional(),
                timeout_ms: zSeltzFetchBody.shape.timeout_ms.unwrap()
                    .min(1000).max(75000).optional(),
            }),
        },
    },
    // The vendor allows 75 s per URL and fetches the batch concurrently.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages",
            description: "URLs returned with status ok",
            consumes: { credit: "default", amount: 0.001 },
        },
        /** At most one billed page per requested URL. */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.urls.length },
        }),
        evidence: ({ data, utils }) => {
            const total = utils.json.len(data.output, "$.results");
            let ok = 0;
            for (let i = 0; i < total; i++) {
                const status = utils.json.get(
                    data.output,
                    "$.results[" + i + "].status",
                );
                if (status === "ok") ok++;
            }
            return { counts: { "RESULT": ok } };
        },
    },
});
