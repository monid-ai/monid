import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "village#v2/companies/enrich";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} realtime_only (synthetic): a live company bills 1 credit`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { domain: "example.com", mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} cached_only (synthetic): bills nothing, whichever identifier`, async () => {
    const unit = await testSealedUnit(ID);
    const bodies: Record<string, Json>[] = [
        { domain: "example.com", mode: "cached_only" },
        {
            linkedin_url:
                "https://www.linkedin.com/company/northwind-analytics-example",
            mode: "cached_only",
        },
        { url: "https://www.example.com", mode: "cached_only" },
    ];
    for (const body of bodies) {
        const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
        const result = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    }
});

Deno.test(`${ID} no match (synthetic 404): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-no-match.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { domain: "example.net", mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: exactly one identifier and a priced mode`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const bad of [
            { domain: "example.com" },
            { domain: "example.com", mode: "cached_first" },
            {
                domain: "example.com",
                url: "https://example.com",
                mode: "cached_only",
            },
            { mode: "cached_only" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: bad as Record<string, Json> },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on VILLAGE_API_KEY)`,
    ignore: liveSkip("village"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { domain: "stripe.com", mode: "cached_only" } },
            mode: "live",
        });
        // shape, not amounts: a 200 carries a company profile; a
        // cache miss is a 404 error body; anything else (401, 403, 5xx)
        // fails the test
        const seen = JSON.stringify(result.output);
        const output = result.output as Record<string, unknown>;
        if (result.httpStatus === 200) {
            assertEquals(result.isProviderError, false, seen);
            const data = output.data as Record<string, unknown>;
            const company = data.company as Record<string, unknown>;
            assertEquals(typeof company.name, "string", seen);
        } else {
            assertEquals(result.httpStatus, 404, seen);
            assertEquals(result.isProviderError, true, seen);
            // Village nests the problem under `error`
            const error = output.error as Record<string, unknown>;
            assertEquals(error.type, "not_found", seen);
            assertEquals(error.status, 404, seen);
            assertEquals(typeof error.detail, "string", seen);
            assertEquals(result.usage, { credits: {}, evidence: {} });
        }
    },
});
