import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#web_search/contents";
const RATE = 0.001;

Deno.test("telnyx#web_search/contents: compiled wire form, $0.001 per requested URL", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/web_search/contents",
    );
    assertEquals(unit.doc.request.method, "POST");
    assertEquals(unit.doc.usage.model, {
        kind: "PER_UNIT",
        unit: "PAGE",
        every: 1,
        label: "pages",
        consumes: { credit: "default", amount: RATE },
    });
    assertEquals(unit.doc.usage.consolidate, undefined);
    assertEquals(unit.doc.lifecycle, undefined);
    assertEquals(unit.doc.timeouts.requestMs, 90_000);
    assertEquals(unit.doc.input.schema.body?.additionalProperties, false);
    assertEquals(unit.doc.input.schema.body?.required, ["urls"]);
});

Deno.test("telnyx#web_search/contents estimate: one page per requested URL", async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, {
        body: {
            urls: ["https://example.com", "https://example.org"],
        },
    });
    assertEquals(usage, {
        credits: { default: 2 * RATE },
        evidence: { PAGE: 2 },
    });
});

Deno.test("telnyx#web_search/contents happy (recorded 2026-12-08): an unfetchable URL is dropped but still billed", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}contents.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                urls: [
                    "https://example.com",
                    "https://this-domain-does-not-exist-monid-test.invalid/page",
                ],
                formats: ["markdown", "metadata"],
                crawl_timeout: 10,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // two URLs asked for, one page came back: Telnyx bills both URLs
    assertEquals(result.usage, {
        credits: { default: 2 * RATE },
        evidence: { PAGE: 2 },
    });
    // the output IS the recorded `data` payload, unwrapped
    const body = fixture.calls[0].res.body as Record<string, unknown>;
    assertEquals(result.output, body.data);
    const results = (result.output as {
        results: { url: string; markdown?: string }[];
    }).results;
    assertEquals(results.length, 1);
    assertEquals(results[0].url, "https://example.com");
    assert(typeof results[0].markdown === "string");
});

Deno.test("telnyx#web_search/contents 401 (recorded): gateway errors[] digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { urls: ["https://example.com"] } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "The API key looks malformed. Check that you copied it correctly.",
    );
});

Deno.test("telnyx#web_search/contents: schema bounds are enforced before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const twentyOne = Array.from(
        { length: 21 },
        (_, i) => `https://example.com/${i}`,
    );
    const bad: Record<string, Json>[] = [
        {},
        { urls: [] },
        { urls: twentyOne },
        { urls: ["not a url"] },
        { urls: ["ftp://example.com/file"] },
        { urls: ["file:///etc/hosts"] },
        { urls: ["https://example.com"], formats: ["pdf"] },
        {
            urls: ["https://example.com"],
            formats: ["html", "markdown", "metadata", "html"],
        },
        { urls: ["https://example.com"], crawl_timeout: 0 },
        { urls: ["https://example.com"], crawl_timeout: 61 },
        { urls: ["https://example.com"], max_age: -1 },
        // the service ignores unknown keys, so a typo must fail here
        { urls: ["https://example.com"], format: ["markdown"] },
    ];
    for (const body of bad) {
        // no fixture: any upstream call fails the test
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // passing near-twins: the documented edges are accepted
    const good: Record<string, Json>[] = [
        { urls: twentyOne.slice(0, 20) },
        {
            urls: ["https://example.com"],
            formats: ["html", "markdown", "metadata"],
        },
        { urls: ["https://example.com"], crawl_timeout: 1, max_age: 0 },
        { urls: ["https://example.com"], crawl_timeout: 60, max_age: null },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#web_search/contents live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    urls: ["https://example.com"],
                    formats: ["markdown"],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: the replay tests pin the bill. A URL can be
        // dropped and a format can be absent, so neither is required here.
        const { results } = result.output as {
            results: { url: string; markdown?: string }[];
        };
        assert(Array.isArray(results), "results is an array");
        for (const page of results) {
            assertEquals(page.url, "https://example.com");
            assert(
                page.markdown === undefined ||
                    typeof page.markdown === "string",
                "markdown is a string when present",
            );
        }
    },
});
