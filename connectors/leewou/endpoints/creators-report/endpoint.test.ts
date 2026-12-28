import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "leewou#creators/report";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": {
        "platform": "instagram",
        "username": "liquiddeath",
        "format": "summary",
    },
};

const replay = async (name: string, input: RunInput = INPUT) => {
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture,
    });
    return { fixture, result };
};

/** The job body the last call answered, without Leewou's receipt. */
const lastBody = (fixture: { calls: { res: { body: Json } }[] }) =>
    fixture.calls[fixture.calls.length - 1].res.body as Record<string, Json>;

Deno.test(`${ID} happy (recorded): the summary report settles 65 credits`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 65 },
        evidence: { CREDIT: 65 },
    });
    // the receipt was a header: the payload relays untouched
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: one report at Leewou's 65`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals((await estimateEndpoint(unit, INPUT)).credits, {
        default: 65,
    });
});

Deno.test(`${ID} provider error (provider-error): 404 creator_not_found, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error");
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "creator_not_found");
    assert(output.message.length > 0);
});

Deno.test(`${ID}: the gate rejects an empty sections list and an unknown format, and passes one section`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "platform": "instagram",
                        "username": "liquiddeath",
                        "sections": [],
                    },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "platform": "instagram",
                        "username": "liquiddeath",
                        "format": "pdf",
                    },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: {
            body: {
                "platform": "instagram",
                "username": "liquiddeath",
                "sections": ["audience"],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: a creator's summary`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "body": {
                    "platform": "instagram",
                    "username": "natgeo",
                    "format": "summary",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        assertEquals(
            (result.output as { format?: string }).format,
            "summary",
        );
    },
});
