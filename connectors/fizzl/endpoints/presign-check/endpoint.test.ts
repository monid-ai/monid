import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const APPROVAL = {
    type: "approval",
    chainId: 8453,
    token: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    spender: "0x000000000022D473030F116dDEE9F6B43aC78BA3",
    amount: "1000000",
};

Deno.test("fizzl#presign/check happy (synthetic): orange approval; $0.01", async () => {
    const unit = await testSealedUnit("fizzl#presign/check");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-presign-check.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: APPROVAL },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals((result.output as Record<string, unknown>).verdict, "orange");
});

Deno.test("fizzl#presign/check: type required and from the list", async () => {
    const unit = await testSealedUnit("fizzl#presign/check");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-presign-check.json`,
    );
    const rejected: Json[] = [{ chainId: 8453 }, { type: "transfer" }];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});
