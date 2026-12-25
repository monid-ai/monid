import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { presentedLive } from "../../test-data.ts";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fiber#person/live-profile";
const INPUT: RunInput = { body: { identifier: "williamhgates" } };
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });

Deno.test(`${ID} found: one lookup draws 2, servedFromCache false, receipt stripped`, async () => {
    const happy = await fixture("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: happy,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.providerHttpStatus, undefined);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
    // the whole recorded profile, minus the receipt, advice and custom_data
    assertEquals(
        result.output,
        presentedLive(happy.calls[0].res.body, false),
    );
});

Deno.test(`${ID} a free receipt: servedFromCache true, nothing billed`, async () => {
    const happy = await fixture("happy");
    const body = happy.calls[0].res.body as Record<string, Json>;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: withResponse(happy, {
            status: 200,
            body: {
                ...body,
                chargeInfo: {
                    method: "free",
                    message: "Served from cache.",
                },
            },
        }),
    });
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(
        (result.output as { output: { servedFromCache: boolean } }).output
            .servedFromCache,
        true,
    );
});

Deno.test(`${ID} not found (Fiber's 404): 200 found:false, billed 2 like Fiber bills it`, async () => {
    const notFound = await fixture("not-found");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { identifier: "no-such-profile-qx7z-20261219" } },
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
    // Fiber's own message, and nothing else (no advice)
    assertEquals(result.output, {
        output: {
            found: false,
            message: (notFound.calls[0].res.body as { message: string })
                .message,
        },
    });
});

Deno.test(`${ID} not found with a receipt: the receipt decides, and never reaches the caller`, async () => {
    const notFound = await fixture("not-found");
    const message = (notFound.calls[0].res.body as { message: string })
        .message;
    const cases: Array<[Json, Json]> = [
        [
            { method: "free", creditsCharged: 0 },
            { credits: {}, evidence: { RESULT: 0 } },
        ],
        [
            { method: "charged-now", creditsCharged: 2 },
            { credits: { default: 2 }, evidence: { RESULT: 1 } },
        ],
    ];
    for (const [chargeInfo, usage] of cases) {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { identifier: "no-such-profile-qx7z-20261219" } },
            mode: "replay",
            fixture: withResponse(notFound, {
                status: 404,
                body: { message, chargeInfo },
            }),
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.providerHttpStatus, 404);
        assertEquals(result.usage, usage, JSON.stringify(chargeInfo));
        assertEquals(result.output, { output: { found: false, message } });
    }
});

Deno.test(`${ID} any other 404: provider error, zero usage, a warning logged`, async () => {
    const warnings: string[] = [];
    const logger = {
        debug() {},
        info() {},
        warn(message: string) {
            warnings.push(message);
        },
        error() {},
        child() {
            return logger;
        },
    };
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: replayFetch(
                withResponse(await fixture("happy"), {
                    status: 404,
                    body: { message: "Not Found" },
                }),
                {},
            ),
        }),
        logger,
    }).load(await testSealedUnit(ID));
    const result = await loaded.run(INPUT);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { message: "Not Found" });
    assert(
        warnings.some((w) => w.includes("not Fiber's not-found answer")),
        JSON.stringify(warnings),
    );
});

Deno.test(`${ID} rate limited (429): provider error, zero usage, message relayed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: withResponse(await fixture("happy"), {
            status: 429,
            body: { message: "Rate limit exceeded, retry in 1 minute" },
        }),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Rate limit exceeded, retry in 1 minute",
    });
});

Deno.test(`${ID} bad key (401): neutral, zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await fixture("synthetic-provider-error"),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test(`${ID} estimate: one lookup`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), INPUT);
    assertEquals(usage, { credits: { default: 2 }, evidence: { RESULT: 1 } });
});

Deno.test(`${ID} input gate: an empty identifier is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: { identifier: "" } },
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
        // shape, not amounts: a known public profile
        const output = (result.output as {
            output?: {
                found?: boolean;
                servedFromCache?: boolean;
                profile?: Record<string, unknown>;
            };
        }).output;
        assertEquals(output?.found, true, JSON.stringify(result.output));
        assertEquals(typeof output?.servedFromCache, "boolean");
        assert(output?.profile);
        assertEquals(typeof output.profile.url, "string");
        assertEquals(typeof output.profile.name, "string");
        assert(!("advice" in (result.output as Record<string, unknown>)));
    },
});
