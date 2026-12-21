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

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fiber#company/live-profile";
const INPUT: RunInput = { body: { type: "slug", value: "microsoft" } };
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });

Deno.test(`${ID} found: one lookup draws 2, servedFromCache false, receipt stripped`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await fixture("happy"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
    const output = (result.output as {
        output: { company: Record<string, Json>; servedFromCache: boolean };
    }).output;
    assertEquals(output.company.name, "Microsoft");
    assertEquals(output.company.slug, "microsoft");
    assertEquals(output.servedFromCache, false);
});

Deno.test(`${ID} not found (Fiber's 404): 200 found:false, billed 2 like Fiber bills it`, async () => {
    const notFound = await fixture("not-found");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { type: "slug", value: "no-such-company-qx7z-20261219" },
        },
        mode: "replay",
        fixture: notFound,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.providerHttpStatus, 404);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, {
        output: {
            found: false,
            message: (notFound.calls[0].res.body as { message: string })
                .message,
        },
    });
});

Deno.test(`${ID} rate limited (429): provider error, zero usage, message relayed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await fixture("synthetic-provider-error"),
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Rate limit exceeded, retry in 1 minute",
        error: "Too Many Requests",
    });
});

Deno.test(`${ID} a 2xx without a company: relayed as is, nothing billed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: withResponse(await fixture("happy"), {
            status: 200,
            body: {
                output: { company: null, isCached404: true },
                chargeInfo: { method: "charged-now", creditsCharged: 0 },
            },
        }),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, {
        output: { company: null, isCached404: true },
    });
});

Deno.test(`${ID} estimate: one lookup`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), INPUT);
    assertEquals(usage, { credits: { default: 2 }, evidence: { RESULT: 1 } });
});

Deno.test(`${ID} input gate: an unknown identifier type is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: { type: "name", value: "Microsoft" } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on FIBER_API_KEY)`,
    ignore: liveSkip("fiber"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts
        const output = (result.output as {
            output?: {
                company?: Record<string, unknown>;
                servedFromCache?: boolean;
            };
        }).output;
        const company = output?.company;
        assert(company, JSON.stringify(result.output));
        assertEquals(typeof company.name, "string");
        assertEquals(typeof company.slug, "string");
        assertEquals(typeof output?.servedFromCache, "boolean");
    },
});
