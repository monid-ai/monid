import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "adpulselabs#stackscope/scan";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): flat $0.0005 PER_CALL`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { queryParams: { domain: "linear.app" } };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}tech-stack-scan-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.count, 1);
    const items = output.items as Record<string, unknown>[];
    assertEquals(items.length, 1);
    assertEquals(items[0].domain, "linear.app");
    assertEquals(items[0].scanStatus, "full");
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "example.com" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}unauthorized-domain.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { error: "unauthorized" });
});

Deno.test(`${ID} schema gate: domain required, strict keys`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}unauthorized-domain.json`);
    const invalid: Record<string, string | number | boolean>[] = [
        {},
        { domain: "" },
        { domain: "linear.app", skipHttp: "yes" },
        { domain: "linear.app", unknownKey: "x" },
    ];
    for (const queryParams of invalid) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            queryParams: {
                domain: "linear.app",
                unpackGtm: true,
                checkDns: true,
                skipHttp: false,
                checkAdsTxt: true,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ADPULSELABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("adpulselabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: "linear.app" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Assert usage shape only; exact rates are covered in replay/estimate tests.
        assertEquals(result.usage.evidence, { CALL: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
        const items = (result.output as Record<string, unknown>)
            .items as Record<string, unknown>[];
        assert(Array.isArray(items) && items.length === 1);
        assertEquals(items[0].domain, "linear.app");
    },
});
