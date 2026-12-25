import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const EXAMPLE: Record<string, Json> = { "name": "Banco Nacional de Cuba" };

Deno.test("agentsvc#sanctions-screen happy (recorded): $0.005 per call, the envelope unwraps to data", async () => {
    const unit = await testSealedUnit("agentsvc#sanctions-screen");
    const fixture = await loadFixture(
        fromFileUrl(
            new URL("./fixtures/sanctions-screen-ok.json", import.meta.url),
        ),
    );
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("success" in output, false);
    assertEquals("data" in output, false);
    assert(Object.keys(output).length > 0, "unwrapped data is not empty");
});

Deno.test("agentsvc#sanctions-screen: invalid input is rejected before the wire call", async () => {
    const unit = await testSealedUnit("agentsvc#sanctions-screen");
    const fixture = await loadFixture(
        fromFileUrl(
            new URL("./fixtures/sanctions-screen-ok.json", import.meta.url),
        ),
    );
    const rejected: Json[] = [
        {},
        { "name": " " },
        { "name": "x", "type": "person" },
        { "name": "x", "threshold": 0.49 },
        { "name": "x", "threshold": 1.01 },
        { "name": "x", "limit": 26 },
    ];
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
            JSON.stringify(body),
        );
    }
});

Deno.test({
    name: "agentsvc#sanctions-screen live (gated on AGENTSVC_API_KEY)",
    ignore: liveSkip("agentsvc"),
    fn: async () => {
        const unit = await testSealedUnit("agentsvc#sanctions-screen");
        const result = await runEndpoint({
            unit,
            input: { body: EXAMPLE },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        assertEquals(result.usage.credits.default, 0.005);
    },
});
