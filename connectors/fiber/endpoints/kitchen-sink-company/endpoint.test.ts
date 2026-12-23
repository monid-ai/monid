import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { presented, SHARED_FIXTURES } from "../../test-data.ts";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fiber#company/match";
const INPUT: RunInput = {
    body: { companyName: { value: "Stripe" }, numCompanies: 3 },
};
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });

Deno.test(`${ID} happy: one search draws 2 however many companies come back`, async () => {
    const happy = await fixture("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: happy,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
    // every recorded company, minus the receipt, advice and custom_data
    assertEquals(result.output, presented(happy.calls[0].res.body));
});

Deno.test(`${ID} six companies are still one search`, async () => {
    const happy = await fixture("happy");
    const row = (happy.calls[0].res.body as { output: { data: Json[] } })
        .output.data[0];
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { companyName: { value: "Stripe" }, numCompanies: 10 },
        },
        mode: "replay",
        fixture: withResponse(happy, {
            status: 200,
            body: {
                output: { data: [row, row, row, row, row, row] },
                chargeInfo: { method: "charged-now", creditsCharged: 2 },
            },
        }),
    });
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID} no match: 200 with nothing found draws nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                companyDomain: { value: "qx7z-no-such-company-20261219.com" },
            },
        },
        mode: "replay",
        fixture: await fixture("miss"),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} rate limited (429): provider error, zero usage, message relayed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(
            `${SHARED_FIXTURES}synthetic-rate-limited.json`,
        ),
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Rate limit exceeded, retry in 1 minute",
        error: "Too Many Requests",
    });
});

Deno.test(`${ID} estimate: one search, whatever numCompanies`, async () => {
    for (const numCompanies of [undefined, 1, 10]) {
        const usage = await estimateEndpoint(await testSealedUnit(ID), {
            body: {
                companyName: { value: "Stripe" },
                ...(numCompanies === undefined ? {} : { numCompanies }),
            },
        });
        assertEquals(usage, {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
        });
    }
});

Deno.test(`${ID} input gate: numCompanies above 10 is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    body: {
                        companyName: { value: "Stripe" },
                        numCompanies: 11,
                    },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} input gate twin: Fiber's null companyDomain passes`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { companyName: { value: "Stripe" }, companyDomain: null },
    });
    assertEquals(usage, { credits: { default: 2 }, evidence: { RESULT: 1 } });
});

Deno.test({
    name: `${ID} live (gated on FIBER_API_KEY)`,
    ignore: liveSkip("fiber"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { companyDomain: { value: "stripe.com" } } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts
        const data = (result.output as { output?: { data?: unknown } })
            .output?.data;
        assert(Array.isArray(data), JSON.stringify(result.output));
        for (const company of data as Record<string, unknown>[]) {
            assertEquals(typeof company.preferred_name, "string");
            assert(Array.isArray(company.domains));
        }
    },
});
