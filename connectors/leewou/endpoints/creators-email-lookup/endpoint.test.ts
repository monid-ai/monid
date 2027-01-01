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

const ID = "leewou#creators/email-lookup";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": { "emails": ["creator@example.com", "nobody@example.com"] },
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

Deno.test(`${ID} synthetic-matched: one of two emails matches: 4 credits`, async () => {
    const { fixture, result } = await replay("synthetic-matched");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { CREDIT: 4 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 4);
    assertEquals(result.output, job);
});

Deno.test(`${ID} unmatched: (recorded) an email nobody is linked to settles zero`, async () => {
    const { fixture, result } = await replay("unmatched", {
        "body": { "emails": ["nobody@example.com"] },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // a zero receipt is EVIDENCE: it settles zero, not the ceiling
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 0);
    assertEquals(result.output, job);
});

Deno.test(`${ID} provider error (provider-error): 401 invalid_api_key, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error", {
        "body": { "emails": ["nobody@example.com"] },
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "invalid_api_key");
    assert(output.message.length > 0);
});

Deno.test(`${ID} estimate: 4 per email asked for, a ceiling (only matches are charged)`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, {
            "body": {
                "emails": ["a@example.com", "b@example.com", "c@example.com"],
            },
        })).credits,
        { default: 12 },
    );
});

Deno.test(`${ID}: the gate rejects 26 emails and an address over 254 characters, and passes 25`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}unmatched.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "emails": [
                            "p0@example.com",
                            "p1@example.com",
                            "p2@example.com",
                            "p3@example.com",
                            "p4@example.com",
                            "p5@example.com",
                            "p6@example.com",
                            "p7@example.com",
                            "p8@example.com",
                            "p9@example.com",
                            "p10@example.com",
                            "p11@example.com",
                            "p12@example.com",
                            "p13@example.com",
                            "p14@example.com",
                            "p15@example.com",
                            "p16@example.com",
                            "p17@example.com",
                            "p18@example.com",
                            "p19@example.com",
                            "p20@example.com",
                            "p21@example.com",
                            "p22@example.com",
                            "p23@example.com",
                            "p24@example.com",
                            "p25@example.com",
                        ],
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
                        "emails": [
                            "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com",
                        ],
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
                "emails": [
                    "p0@example.com",
                    "p1@example.com",
                    "p2@example.com",
                    "p3@example.com",
                    "p4@example.com",
                    "p5@example.com",
                    "p6@example.com",
                    "p7@example.com",
                    "p8@example.com",
                    "p9@example.com",
                    "p10@example.com",
                    "p11@example.com",
                    "p12@example.com",
                    "p13@example.com",
                    "p14@example.com",
                    "p15@example.com",
                    "p16@example.com",
                    "p17@example.com",
                    "p18@example.com",
                    "p19@example.com",
                    "p20@example.com",
                    "p21@example.com",
                    "p22@example.com",
                    "p23@example.com",
                    "p24@example.com",
                ],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: an email nobody is linked to`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { "body": { "emails": ["nobody@example.com"] } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        const output = result.output as { status: string };
        assertEquals(output.status, "completed");
    },
});
