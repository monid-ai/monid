import type { Json } from "@shared/core";
import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "postpeer#v1/ai/write";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const description = "Announce the Friday launch.";

Deno.test(`${ID} returns the caption and settles the receipt separately`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(chains + "synthetic-write.json");
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                description,
                platforms: ["linkedin", "twitter"],
                existingContent: "Friday launch.",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        success: true,
        content: "We launch Friday!",
    });
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CALL: 1 },
    });
});

Deno.test(`${ID} insufficient credits cost nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { description } },
        mode: "replay",
        fixture: await loadFixture(chains + "synthetic-error.json"),
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} rejects invalid briefs and unknown platforms before sending`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(chains + "synthetic-write.json");
    const invalid: Json[] = [
        {},
        { description: "ab" },
        { description: "x".repeat(1501) },
        { description, platforms: ["x"] },
        { description, publishNow: true },
    ];
    for (const body of invalid) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live caption generation (2 credits)`,
    ignore: liveSkip("postpeer"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { description } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits.default, 2);
        const output = result.output as Record<string, unknown>;
        assertEquals(
            typeof output.content === "string" && output.content.length > 0,
            true,
        );
    },
});
