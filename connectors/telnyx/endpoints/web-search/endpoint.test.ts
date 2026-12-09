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
const ID = "telnyx#web_search";

Deno.test("telnyx#web_search: compiled wire form, bearer auth, flat $0.005 per call", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.url, "https://api.telnyx.com/v2/web_search");
    assertEquals(unit.doc.request.method, "POST");
    assertEquals(unit.doc.usage.model, {
        kind: "PER_CALL",
        consumes: { credit: "default", amount: 0.005 },
        label: "search",
    });
    // no vendor meter on the wire: the derived fold is the bill
    assertEquals(unit.doc.usage.consolidate, undefined);
    assertEquals(unit.doc.input.schema.body?.additionalProperties, false);
    assertEquals(unit.doc.input.schema.body?.required, ["query"]);
});

Deno.test("telnyx#web_search happy (recorded 2026-12-08): one call billed, `data` envelope unwrapped", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}web-search.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { query: "solid-state battery suppliers", count: 3 },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { CALL: 1 },
    });
    // the output IS the recorded `data` payload, nothing added or dropped
    const body = fixture.calls[0].res.body as Record<string, unknown>;
    assertEquals(result.output, body.data);
    const results = (result.output as {
        results: Record<string, unknown[]>;
    }).results;
    assertEquals(results.web.length, 2);
    assert(!("news" in results), "news is absent, not empty, here");
});

Deno.test("telnyx#web_search 401 (recorded): gateway errors[] digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const body = fixture.calls[0].res.body;
    assertEquals(result.output, {
        message:
            "The API key looks malformed. Check that you copied it correctly.",
        raw: body,
    });
});

Deno.test("telnyx#web_search 400 (recorded): both domain filters rejected, service error digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${FIXTURES}web-search-domain-conflict.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "battery suppliers",
                include_domains: ["arxiv.org"],
                exclude_domains: ["pinterest.com"],
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "Provider rejected the combination of include_domains and exclude_domains",
    );
});

Deno.test("telnyx#web_search: schema bounds are enforced before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}web-search.json`);
    const bad: Record<string, Json>[] = [
        { query: "" },
        { query: "x", count: 0 },
        { query: "x", count: 101 },
        { query: "x", country: "USA" },
        { query: "x", safesearch: "high" },
        // a misspelled filter must fail, not return unfiltered results
        { query: "x", include_domain: ["arxiv.org"] },
    ];
    for (const body of bad) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // passing near-twins: the documented edges are accepted
    const good: Record<string, Json>[] = [
        { query: "x".repeat(2000) },
        { query: "x", count: 1 },
        { query: "x", count: 100 },
        { query: "x", country: "us", safesearch: "strict" },
        { query: "x", include_domains: ["arxiv.org"], livecrawl: true },
        { query: "x", exclude_domains: ["example.com"], freshness: "pw" },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#web_search live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { query: "deno 2 release notes", count: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 0.005 },
            evidence: { CALL: 1 },
        });
        const output = result.output as { results?: { web?: unknown[] } };
        assert(Array.isArray(output.results?.web), "results.web present");
    },
});
