import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "skael#api/enrichments/verify_email";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const BODY = { email: "info@example.com" };

const run = async (fixture: string) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test(`${ID}: a verdict settles the 3 credits on Skael's receipt`, async () => {
    const result = await run("synthetic-verify.json");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { CREDIT: 3 },
    });
    const verdict = (result.output as { output: Record<string, unknown> })
        .output;
    assertEquals(verdict.code, 6);
    assertEquals(verdict.is_role, true);
});

Deno.test(`${ID}: a rate-limited read holds the run open, the next read settles`, async () => {
    const result = await run("synthetic-read-transient.json");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 3 });
});

Deno.test(`${ID}: an idempotent replay settles on the submit, no read`, async () => {
    const result = await run("synthetic-replayed.json");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 3 });
});

Deno.test(`${ID} estimate: 3 credits`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: BODY,
    });
    assertEquals(usage.credits, { default: 3 });
});

Deno.test(`${ID}: the gate rejects a malformed address`, async () => {
    await assertRejects(
        async () =>
            runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: { email: "not-an-address" } },
                mode: "replay",
                fixture: await loadFixture(`${chains}synthetic-verify.json`),
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live: a verification settles on Skael's receipt`,
    ignore: liveSkip("skael"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: BODY },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(typeof result.usage.evidence.CREDIT, "number");
    },
});
