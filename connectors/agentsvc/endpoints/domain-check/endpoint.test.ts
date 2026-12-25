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
const EXAMPLE: Record<string, Json> = { "domain": "github.com" };

Deno.test("agentsvc#domain-check happy (recorded): $0.009 per call, the envelope unwraps to data", async () => {
    const unit = await testSealedUnit("agentsvc#domain-check");
    const fixture = await loadFixture(
        fromFileUrl(
            new URL("./fixtures/domain-check-ok.json", import.meta.url),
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
        credits: { default: 0.009 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("success" in output, false);
    assertEquals("data" in output, false);
    assert(Object.keys(output).length > 0, "unwrapped data is not empty");
});

Deno.test("agentsvc#domain-check: invalid input is rejected before the wire call", async () => {
    const unit = await testSealedUnit("agentsvc#domain-check");
    const fixture = await loadFixture(
        fromFileUrl(
            new URL("./fixtures/domain-check-ok.json", import.meta.url),
        ),
    );
    const rejected: Json[] = [{}, { "domain": "" }, { "domain": "a b.com" }, {
        "domain": "example.com",
        "bogus": 1,
    }];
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
    name: "agentsvc#domain-check live (gated on AGENTSVC_API_KEY)",
    ignore: liveSkip("agentsvc"),
    fn: async () => {
        const unit = await testSealedUnit("agentsvc#domain-check");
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
        assertEquals(result.usage.credits.default, 0.009);
    },
});
