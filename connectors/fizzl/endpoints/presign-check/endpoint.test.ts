import { assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "fizzl#presign/check";
const INPUT: RunInput = {
    body: {
        type: "approval",
        chainId: 8453,
        token: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        spender: "0x000000000022D473030F116dDEE9F6B43aC78BA3",
        amount: "1000000",
    },
};

Deno.test(`${ID} happy (synthetic): output is the vendor body; $0.01`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-presign-check.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized-presign.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: near-valid input is rejected before any call`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-presign-check.json`,
    );
    const rejected: RunInput[] = [
        { body: { ...(INPUT.body as Record<string, Json>), type: "transfer" } },
        { body: { ...(INPUT.body as Record<string, Json>), chainId: 5 } },
        {
            body: {
                type: "message",
                message: "x".repeat(16385),
            },
        },
    ];
    for (const input of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
});

Deno.test(`${ID}: a message at the 16,384-character cap is accepted`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-presign-check.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { type: "message", message: "x".repeat(16384) } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
});

Deno.test({
    name: `${ID} live (gated on FIZZL_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("fizzl"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        const output = result.output as Record<string, Json>;
        assertEquals(
            ["green", "orange", "red"].includes(output.verdict as string),
            true,
        );
        assertEquals(Array.isArray(output.reasons), true);
    },
});
