import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * What the eight endpoints share, all of it declared in provider.ts: the
 * credit functions and the error shape. Everything else is tested beside the
 * endpoint it belongs to.
 */
const HERE = fromFileUrl(new URL("./", import.meta.url));
const ID = "feedrows#facebook/post-search";
const INPUT = { queryParams: { q: "electric bikes", sort: "recent" } };
const happyFixture = () =>
    loadFixture(
        `${HERE}endpoints/facebook-post-search/fixtures/synthetic-happy.json`,
    );

Deno.test("feedrows: usage fn provenance: every endpoint runs the provider's own functions", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("feedrows#")
    );
    assertEquals(ids.sort(), [
        "feedrows#adlibrary/google/ads",
        "feedrows#amazon/bestsellers",
        "feedrows#facebook/ads",
        "feedrows#facebook/page-search",
        "feedrows#facebook/post-search",
        "feedrows#instagram/reels-search",
        "feedrows#jobs/indeed/search",
        "feedrows#jobs/naukri/search",
    ]);
    const first = bundle.endpoints[ID];
    assertEquals(
        [
            first.usage.estimate.$fn.key,
            first.usage.evidence.$fn.key,
            first.usage.consolidate!.$fn.key,
            first.output.fromError!.$fn.key,
        ].map((key) => bundle.fnTable[key].provenance),
        [
            "connectors/feedrows/provider.ts#usage.estimate",
            "connectors/feedrows/provider.ts#usage.evidence",
            "connectors/feedrows/provider.ts#usage.consolidate",
            "connectors/feedrows/provider.ts#output.fromError",
        ],
    );
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.estimate, first.usage.estimate, id);
        assertEquals(doc.usage.evidence, first.usage.evidence, id);
        assertEquals(doc.usage.consolidate, first.usage.consolidate, id);
        assertEquals(doc.output.fromError, first.output.fromError, id);
        assertEquals(doc.auth.inject, first.auth.inject, id);
    }
});

Deno.test("feedrows: the estimate is one credit", async () => {
    assertEquals(await estimateEndpoint(await testSealedUnit(ID), INPUT), {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

/** [status, code, what the caller sees: true = retryable, false = final,
 *  null = the neutral provider_unavailable] */
const ERRORS: [number, string, boolean | null][] = [
    [400, "invalid_request", false],
    [400, "invalid_cursor", false],
    [404, "not_found", false],
    [404, "private", false],
    [404, "no_data", false],
    [422, "personal_profile", false],
    [422, "unsupported_link", false],
    [422, "source_closed", false],
    [502, "upstream_error", true],
    [502, "upstream_unreachable", true],
    [502, "upstream_timeout", true],
    [502, "facebook_refused", true],
    [504, "timeout", true],
    [401, "missing_key", null],
    [401, "invalid_key", null],
    [402, "out_of_credits", null],
    [429, "rate_limited", null],
    [429, "over_capacity", null],
    [429, "too_many_failures", null],
    [429, "free_limit", null],
    [503, "service_unavailable", null],
    [503, "internal_error", null],
    [502, "a_code_we_do_not_know", null],
];

Deno.test("feedrows: errors are free, and only those about the question keep their words", async () => {
    const unit = await testSealedUnit(ID);
    const happy = await happyFixture();
    for (const [status, code, seen] of ERRORS) {
        const fixture = await loadFixture(
            `${HERE}fixtures/synthetic-error.json`,
        );
        fixture.calls[0].req.url = happy.calls[0].req.url;
        fixture.calls[0].res.status = status;
        fixture.calls[0].res.body = {
            ok: false,
            error: { code, message: "See /api/v1/facebook/page-search." },
            meta: { request_id: "req_x", credits_charged: 0, credits_left: 7 },
        };
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status, code);
        assertEquals(result.isProviderError, true, code);
        assertEquals(result.usage, { credits: {}, evidence: {} }, code);
        assertEquals(
            result.output,
            seen === null
                ? {
                    code: "provider_unavailable",
                    message: "Service temporarily unavailable. Retry later.",
                }
                : {
                    code,
                    message: "See /facebook/page-search.",
                    retryable: seen,
                },
            code,
        );
    }
});

Deno.test("feedrows: an error body without a code, and a success without a receipt", async () => {
    const unit = await testSealedUnit(ID);
    const broken = await happyFixture();
    broken.calls[0].res.status = 502;
    broken.calls[0].res.body = "Bad gateway";
    const failed = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: broken,
    });
    assertEquals(failed.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });

    const noReceipt = await happyFixture();
    noReceipt.calls[0].res.body = { ok: true, data: { items: [] }, meta: {} };
    const settled = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: noReceipt,
    });
    assertEquals(settled.usage.credits, {});
});
