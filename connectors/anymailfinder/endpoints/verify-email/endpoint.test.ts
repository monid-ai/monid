import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "anymailfinder#verify-email";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { email: "jane.doe@example.com" } };

/** The vendor's meter is lifted out of the output (provider consolidate). */
const withoutMeter = (body: Json): Json => {
    const { credits_charged: _meter, ...rest } = body as Record<string, Json>;
    return rest;
};

const run = async (fixtureName: string, input: RunInput = INPUT) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}${fixtureName}.json`),
    });

Deno.test(`${ID} happy (synthetic): a valid verdict: 0.2 credits`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await run("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.2 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, withoutMeter(fixture.calls[0].res.body));
});

Deno.test(`${ID} an invalid verdict (synthetic): still 0.2`, async () => {
    const result = await run("synthetic-invalid");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.2 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID} a risky verdict (synthetic): free although the vendor's receipt says 0.2`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-risky.json`);
    const result = await run("synthetic-risky");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, withoutMeter(fixture.calls[0].res.body));
});

Deno.test(`${ID} provider error (synthetic 401): the account's refusal answers 503 provider_unavailable, zero usage`, async () => {
    const result = await run("synthetic-provider-error");
    assertEquals(result.httpStatus, 503);
    assertEquals(result.providerHttpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { message: string; error_code: string };
    assertEquals(output.error_code, "provider_unavailable");
    assertEquals(
        output.message,
        "The provider is temporarily unavailable. Please try again later.",
    );
});

Deno.test(`${ID}: the schema gate - the vendor's rules and strictness`, async () => {
    for (
        const bad of [
            {},
            { email: "not-an-email" },
            { email: "jane.doe@example.com", extra: true },
        ]
    ) {
        await assertRejects(
            () => run("synthetic-happy", { body: bad as Record<string, Json> }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on ANYMAILFINDER_API_KEY)`,
    ignore: liveSkip("anymailfinder"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(
            ["valid", "risky", "invalid"].includes(
                output.email_status as string,
            ),
            true,
        );
        assertEquals("credits_charged" in output, false);
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        for (const amount of Object.values(result.usage.credits)) {
            assertEquals(typeof amount, "number");
        }
    },
});
