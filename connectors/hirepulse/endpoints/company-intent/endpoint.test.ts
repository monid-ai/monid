import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "hirepulse#company-intent";

const run = async (fixture: string, domain: string) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { domain } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}${fixture}`),
    });

Deno.test("hirepulse#company-intent happy: status ok bills one result at $0.01", async () => {
    const result = await run("happy.json", "ramp.com");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "ok");
    assertEquals(typeof output.intent_score, "number");
});

Deno.test("hirepulse#company-intent not_found is free", async () => {
    const result = await run("not-found.json", "neverssl.com");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "not_found",
    );
});

Deno.test("hirepulse#company-intent provider error: 401 is data, zero usage", async () => {
    const result = await run("provider-error.json", "ramp.com");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "hirepulse#company-intent live (gated on HIREPULSE_API_KEY)",
    ignore: liveSkip("hirepulse"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { domain: "ramp.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
