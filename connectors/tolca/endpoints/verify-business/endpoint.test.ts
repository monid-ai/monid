import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "tolca#v1/verify-business";
const PRICE = 0.05;
const fixture = (name: string) =>
    loadFixture(
        fromFileUrl(new URL(`./fixtures/${name}.json`, import.meta.url)),
    );

Deno.test(`${ID} happy (recorded) (allow): one call at list price, body untouched`, async () => {
    const loaded = await fixture("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                "name": "Apple Inc.",
                "country": "US",
            },
        },
        mode: "replay",
        fixture: loaded,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: PRICE },
        evidence: { CALL: 1 },
    });
    // no billing field is added to or taken from the vendor body
    assertEquals(result.output, loaded.calls[0].res.body);
    const output = result.output as Record<string, unknown>;
    assertEquals("usage" in output, false);
    assertEquals("credits" in output, false);
    assertEquals(output.action, "allow");
    assertEquals((output.receipt as Record<string, unknown>).alg, "Ed25519");
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                "name": "Apple Inc.",
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-provider-error"),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: country is ISO alpha-2; a two-letter country passes`, async () => {
    const unit = await testSealedUnit(ID);
    const loaded = await fixture("synthetic-provider-error");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "name": "Apple Inc.",
                        "country": "USA",
                    },
                },
                mode: "replay",
                fixture: loaded,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near-twin clears the gate and reaches the (replayed) wire
    const ok = await runEndpoint({
        unit,
        input: {
            body: {
                "name": "Apple Inc.",
                "country": "US",
            },
        },
        mode: "replay",
        fixture: loaded,
    });
    assertEquals(ok.httpStatus, 401);
});

Deno.test({
    name: `${ID} live (gated on TOLCA_API_KEY)`,
    ignore: liveSkip("tolca"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    "name": "Apple Inc.",
                    "country": "US",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: PRICE },
            evidence: { CALL: 1 },
        });
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.action, "string");
    },
});
