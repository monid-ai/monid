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

const ID = "leewou#creators/contacts";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": { "platform": "instagram", "username": "liquiddeath" },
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

Deno.test(`${ID} happy (recorded): contacts found settle 16 credits`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 16 },
        evidence: { CREDIT: 16 },
    });
    // the receipt was a header: the payload relays untouched
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: Leewou's 16, charged only when a contact is found`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals((await estimateEndpoint(unit, INPUT)).credits, {
        default: 16,
    });
});

Deno.test(`${ID} provider error (provider-error): 400 invalid_request, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error");
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "invalid_request");
    assert(output.message.length > 0);
});

Deno.test(`${ID}: the gate rejects an empty handle and an unknown field, and passes a profile link`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { "platform": "instagram", "username": "" } },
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
                        "fields": ["email"],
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
                "username": "https://www.instagram.com/liquiddeath/",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: a brand's contacts`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { "body": { "platform": "youtube", "username": "@natgeo" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        const output = result.output as { emails: Json[]; links: Json[] };
        assert(Array.isArray(output.emails));
        assert(Array.isArray(output.links));
    },
});
