import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const EXAMPLE: Record<string, Json> = {
    "url": "https://example.com",
    "max_chars": 8000,
};

Deno.test("agentsvc#web-scrape happy (recorded): $0.0015 per call, the envelope unwraps to data", async () => {
    const unit = await testSealedUnit("agentsvc#web-scrape");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/web-scrape-ok.json", import.meta.url)),
    );
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0015 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("success" in output, false);
    assertEquals("data" in output, false);
    assert(Object.keys(output).length > 0, "unwrapped data is not empty");
});

Deno.test("agentsvc#web-scrape: a receipt that differs from the pinned price wins, the fold rides as mismatch", async () => {
    const unit = await testSealedUnit("agentsvc#web-scrape");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/web-scrape-ok.json", import.meta.url)),
    );
    const body = fixture.calls[0].res.body as Record<string, Json>;
    body.payment = {
        ...(body.payment as Record<string, Json>),
        charged_usd: 0.002,
    };
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { CALL: 1 },
        mismatch: { derived: { default: 0.0015 } },
    });
});

Deno.test("agentsvc#web-scrape: a 200 without a receipt falls back to the pinned price", async () => {
    const unit = await testSealedUnit("agentsvc#web-scrape");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/web-scrape-ok.json", import.meta.url)),
    );
    const body = fixture.calls[0].res.body as Record<string, Json>;
    delete body.payment;
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 0.0015 },
        evidence: { CALL: 1 },
    });
});

Deno.test("agentsvc#web-scrape: invalid input is rejected before the wire call", async () => {
    const unit = await testSealedUnit("agentsvc#web-scrape");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/web-scrape-ok.json", import.meta.url)),
    );
    const rejected: Json[] = [
        {},
        { "url": "" },
        { "url": "ftp://x.test" },
        { "url": "https://example.com", "max_chars": 0 },
        { "url": "https://example.com", "max_chars": 60001 },
        { "url": "https://example.com", "render": "yes" },
        { "url": "https://example.com", "bogus": 1 },
    ];
    for (const body of rejected) {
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
});

Deno.test("agentsvc#web-scrape provider error (recorded 402, malformed token): data, zero usage", async () => {
    const unit = await testSealedUnit("agentsvc#web-scrape");
    const fixture = await loadFixture(
        `${fixturesDir}malformed-token-web-scrape.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.error, "malformed_credit_token");
    assertEquals(output.charged, false);
});

Deno.test({
    name: "agentsvc#web-scrape live (gated on AGENTSVC_API_KEY)",
    ignore: liveSkip("agentsvc"),
    fn: async () => {
        const unit = await testSealedUnit("agentsvc#web-scrape");
        const result = await runEndpoint({
            unit,
            input: { body: EXAMPLE },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        assertEquals(result.usage.credits.default, 0.0015);
    },
});
