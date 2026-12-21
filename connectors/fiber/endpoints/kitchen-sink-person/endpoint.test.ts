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
const ID = "fiber#person/match";
const SLUG = { identifier: "linkedinSlug", value: "williamhgates" };
const INPUT: RunInput = { body: { profileIdentifier: SLUG } };
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });

Deno.test(`${ID} without liveFetch: one person draws one lookup only`, async () => {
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
        evidence: { lookup: 1, live_fetch: 0 },
    });
    // the recorded person, minus the receipt, advice and custom_data
    assertEquals(result.output, presented(happy.calls[0].res.body));
});

Deno.test(`${ID} with liveFetch: one person draws a lookup and a live fetch`, async () => {
    const liveFetch = await fixture("live-fetch");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { profileIdentifier: SLUG, liveFetch: true } },
        mode: "replay",
        fixture: liveFetch,
    });
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { lookup: 1, live_fetch: 1 },
    });
    // the recorded person, minus the receipt, advice and custom_data
    assertEquals(result.output, presented(liveFetch.calls[0].res.body));
});

Deno.test(`${ID} a Crunchbase slug is accepted`, async () => {
    const crunchbase = await fixture("crunchbase");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profileIdentifier: {
                    identifier: "crunchbaseSlug",
                    value: "bill-gates",
                },
            },
        },
        mode: "replay",
        fixture: crunchbase,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { lookup: 1, live_fetch: 0 },
    });
    // the recorded person, minus the receipt, advice and custom_data
    assertEquals(result.output, presented(crunchbase.calls[0].res.body));
});

Deno.test(`${ID} people counted at most numProfiles`, async () => {
    const live = await fixture("live-fetch");
    const row = (live.calls[0].res.body as { output: { data: Json[] } })
        .output.data[0];
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { profileIdentifier: SLUG, numProfiles: 2, liveFetch: true },
        },
        mode: "replay",
        fixture: withResponse(live, {
            status: 200,
            body: {
                output: { data: [row, row, row] },
                chargeInfo: { method: "charged-now", creditsCharged: 8 },
            },
        }),
    });
    assertEquals(result.usage, {
        credits: { default: 8 },
        evidence: { lookup: 2, live_fetch: 2 },
    });
});

Deno.test(`${ID} no match: 200 with nothing found draws nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { emailAddress: "nobody@example.com" } },
        mode: "replay",
        fixture: await fixture("synthetic-miss"),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { lookup: 0, live_fetch: 0 },
    });
});

Deno.test(`${ID} opted out (410): Fiber's message kept, zero usage`, async () => {
    const optedOut = await loadFixture(
        `${SHARED_FIXTURES}synthetic-opted-out.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profileIdentifier: {
                    identifier: "linkedinSlug",
                    value: "opted-out-person",
                },
            },
        },
        mode: "replay",
        fixture: optedOut,
    });
    assertEquals(result.httpStatus, 410);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: (optedOut.calls[0].res.body as { message: string }).message,
    });
});

Deno.test(`${ID} estimate: defaults hold one lookup, no live fetch`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), INPUT);
    assertEquals(usage, {
        credits: { default: 2 },
        evidence: { lookup: 1, live_fetch: 0 },
    });
});

Deno.test(`${ID} estimate: liveFetch doubles each held person`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { profileIdentifier: SLUG, numProfiles: 3, liveFetch: true },
    });
    assertEquals(usage, {
        credits: { default: 12 },
        evidence: { lookup: 3, live_fetch: 3 },
    });
});

Deno.test(`${ID} input gate: an unknown profile identifier kind is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    body: {
                        profileIdentifier: {
                            identifier: "twitter",
                            value: "BillGates",
                        },
                    },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} input gate twin: Fiber's null emailAddress passes`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { profileIdentifier: SLUG, emailAddress: null },
    });
    assertEquals(usage, {
        credits: { default: 2 },
        evidence: { lookup: 1, live_fetch: 0 },
    });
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
        const data = (result.output as { output?: { data?: unknown } })
            .output?.data;
        assert(Array.isArray(data), JSON.stringify(result.output));
        for (const profile of data as Record<string, unknown>[]) {
            assertEquals(typeof profile.url, "string");
            assertEquals(typeof profile.name, "string");
        }
    },
});
